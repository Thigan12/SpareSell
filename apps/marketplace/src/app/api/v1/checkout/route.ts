import {
  getCustomerSession,
  isSameOriginRequest,
} from '@/server/customer-session';
import { createHash, randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import {
  orderConfirmationEmail,
  Prisma,
  prisma,
  sendTransactionalEmail,
} from '@sparesell/database';
import {
  checkoutFormSchema,
  COD_MAX_ORDER_LKR,
  checkPartFitment,
  fitmentSelectionSchema,
  getDistrictDeliveryQuote,
  readCatalogAttributes,
} from '@sparesell/shared';
import { z } from 'zod';
import { orderInclude, receipt } from '@/server/order-receipts';
import {
  isBankTransferConfigured,
  parseBankSlipUpload,
} from '@/server/slip-upload';

const PENDING_RESERVATION_TTL_MS = 48 * 60 * 60 * 1000;

const cartSchema = z.object({
  key: z.string().uuid(),
  vehicle: fitmentSelectionSchema.optional(),
  expectedTotalLkr: z.number().int().nonnegative().max(1_000_000_000),
  items: z
    .array(
      z.object({
        productId: z.string().min(1).max(100),
        offerId: z.string().min(1).max(100),
        expectedUnitPriceLkr: z.number().int().nonnegative().optional(),
        qty: z.number().int().min(1).max(100),
      })
    )
    .min(1)
    .max(50),
});

class CheckoutError extends Error {}

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
  }
  const contentLength = Number(request.headers.get('content-length'));
  if (contentLength > 6 * 1024 * 1024) {
    return NextResponse.json(
      { error: 'Checkout upload is too large' },
      { status: 413 }
    );
  }
  try {
    const form = await request.formData();
    const slip = form.get('slip');
    const file = slip && typeof slip !== 'string' ? slip : undefined;
    const input = checkoutFormSchema.safeParse({
      fullName: form.get('fullName'),
      phone: form.get('phone'),
      email: form.get('email') ?? undefined,
      district: form.get('district'),
      address: form.get('address'),
      paymentMethod: form.get('paymentMethod'),
      bankReference: form.get('bankReference') ?? undefined,
      slipFileName: file?.name,
    });
    const cart = cartSchema.safeParse(JSON.parse(String(form.get('cart'))));
    if (!input.success || !cart.success) {
      return NextResponse.json(
        { error: 'Invalid checkout or cart details' },
        { status: 400 }
      );
    }
    const details = input.data;
    if (
      details.fullName.length > 150 ||
      details.address.length > 500 ||
      (details.bankReference?.length ?? 0) > 100
    ) {
      return NextResponse.json(
        { error: 'Invalid delivery or transfer details' },
        { status: 400 }
      );
    }
    const baseQuote = getDistrictDeliveryQuote(details.district, 1);
    if (!baseQuote) {
      return NextResponse.json(
        { error: 'Delivery to this district is not supported yet' },
        { status: 400 }
      );
    }

    const bankTransfer = details.paymentMethod === 'BANK_SLIP';
    let parsedSlip:
      | { bytes: Buffer; fileName: string; mimeType: string; size: number }
      | undefined;
    if (bankTransfer) {
      if (!isBankTransferConfigured()) {
        return NextResponse.json(
          { error: 'Bank transfers are unavailable' },
          { status: 503 }
        );
      }
      const upload = await parseBankSlipUpload(file);
      if (!upload.ok) {
        return NextResponse.json({ error: upload.error }, { status: 400 });
      }
      parsedSlip = upload;
    } else if (!baseQuote.codSupported) {
      return NextResponse.json(
        { error: 'Cash on Delivery is unavailable for this district' },
        { status: 400 }
      );
    }

    const { key, items, expectedTotalLkr, vehicle } = cart.data;
    if (new Set(items.map((line) => line.offerId)).size !== items.length) {
      return NextResponse.json(
        { error: 'Duplicate offer in cart' },
        { status: 400 }
      );
    }
    const checkoutFingerprint = createHash('sha256')
      .update(JSON.stringify({ details, items, expectedTotalLkr, vehicle }))
      .update(parsedSlip?.bytes ?? '')
      .digest('hex');

    const session = await getCustomerSession(request);
    const customerId = session?.customerId ?? null;
    const customerEmail = (
      details.email?.trim() ||
      session?.customer.email ||
      undefined
    )?.toLowerCase();

    const existing = await prisma.masterCustomerOrder.findUnique({
      where: { checkoutKey: key },
      include: orderInclude,
    });
    if (existing) {
      if (
        existing.marketplaceCustomerId &&
        existing.marketplaceCustomerId !== customerId
      ) {
        return NextResponse.json(
          { error: 'Sign in to the account used at checkout' },
          { status: 403 }
        );
      }
      if (existing.checkoutFingerprint !== checkoutFingerprint) {
        throw new CheckoutError('Checkout key already used');
      }
      return NextResponse.json({ order: receipt(existing) });
    }

    const order = await prisma.$transaction(
      async (tx) => {
        const offers = await tx.shopPartOffer.findMany({
          where: {
            id: { in: items.map((line) => line.offerId) },
            product: { isPublished: true },
            shop: { activeStatus: 'ACTIVE' },
          },
          include: { product: true },
        });
        const lines = items.map((item) => {
          const offer = offers.find(
            (entry) =>
              entry.id === item.offerId && entry.productId === item.productId
          );
          if (!offer || offer.stockQty < item.qty) {
            throw new CheckoutError(
              'An item is unavailable in the requested quantity'
            );
          }
          if (
            vehicle &&
            checkPartFitment(
              readCatalogAttributes(offer.product.specificationsJson).fitmentRules,
              vehicle
            ) === 'DOES_NOT_FIT'
          ) {
            throw new CheckoutError(
              `${offer.product.name} does not fit the selected vehicle`
            );
          }
          if (
            item.expectedUnitPriceLkr !== undefined &&
            item.expectedUnitPriceLkr !== offer.product.salePriceLkr
          ) {
            throw new CheckoutError(
              'A part price changed. Check the latest stock and prices before placing your order.'
            );
          }
          const unitsPerPack = readCatalogAttributes(
            offer.product.specificationsJson
          ).partDetails?.packQuantity;
          const customerLineTotalLkr = item.qty * offer.product.salePriceLkr;
          const lineBasePayoutLkr = item.qty * offer.shopBasePriceLkr;
          return {
            offer,
            item,
            unitsPerPack,
            customerLineTotalLkr,
            lineBasePayoutLkr,
          };
        });

        const groups = new Map<string, typeof lines>();
        for (const line of lines) {
          const group = groups.get(line.offer.shopId) ?? [];
          group.push(line);
          groups.set(line.offer.shopId, group);
        }

        const deliveryQuote = getDistrictDeliveryQuote(
          details.district,
          groups.size
        );
        if (!deliveryQuote) {
          throw new CheckoutError('Delivery district is not supported');
        }

        const subtotalLkr = lines.reduce(
          (total, line) => total + line.customerLineTotalLkr,
          0
        );
        const deliveryFeeLkr = deliveryQuote.totalDeliveryFeeLkr;
        const totalLkr = subtotalLkr + deliveryFeeLkr;

        if (totalLkr !== expectedTotalLkr) {
          throw new CheckoutError(
            'Prices or delivery fee changed. Re-check your cart and try again.'
          );
        }
        if (!bankTransfer && totalLkr > COD_MAX_ORDER_LKR) {
          throw new CheckoutError('Order exceeds the cash-on-delivery limit');
        }

        for (const line of [...lines].sort((a, b) =>
          a.offer.id.localeCompare(b.offer.id)
        )) {
          const reserved = await tx.shopPartOffer.updateMany({
            where: { id: line.offer.id, stockQty: { gte: line.item.qty } },
            data: { stockQty: { decrement: line.item.qty } },
          });
          if (!reserved.count) {
            throw new CheckoutError('Stock changed while placing this order');
          }
        }

        const orderNumber = `ORD-${new Date().getUTCFullYear()}-${randomUUID()}`;
        const slipId = randomUUID();
        const bankReference = details.bankReference?.toUpperCase();
        const duplicate =
          bankReference &&
          (await tx.bankSlipRecord.findFirst({
            where: { bankReference },
            select: { id: true },
          }));

        return tx.masterCustomerOrder.create({
          data: {
            orderNumber,
            checkoutKey: key,
            checkoutFingerprint,
            marketplaceCustomerId: customerId,
            customerName: details.fullName,
            customerPhone: details.phone,
            customerEmail,
            deliveryAddress: details.address,
            deliveryDistrict: details.district,
            paymentMethod: bankTransfer ? 'BANK_TRANSFER' : 'CASH_ON_DELIVERY',
            paymentStatus: bankTransfer
              ? 'AWAITING_SLIP_VERIFICATION'
              : 'COD_PENDING_CONFIRMATION',
            subtotalLkr,
            deliveryFeeLkr,
            totalLkr,
            expiresAt: new Date(Date.now() + PENDING_RESERVATION_TTL_MS),
            subOrders: {
              create: Array.from(groups, ([shopId, group], index) => {
                const customerSubtotalLkr = group.reduce(
                  (sum, line) => sum + line.customerLineTotalLkr,
                  0
                );
                const basePayoutTotalLkr = group.reduce(
                  (sum, line) => sum + line.lineBasePayoutLkr,
                  0
                );
                return {
                  shopId,
                  subOrderNumber: `${orderNumber}-${index + 1}`,
                  customerSubtotalLkr,
                  basePayoutTotalLkr,
                  platformGrossMarginLkr: customerSubtotalLkr - basePayoutTotalLkr,
                  items: {
                    create: group.map(
                      ({
                        offer,
                        item,
                        unitsPerPack,
                        customerLineTotalLkr,
                        lineBasePayoutLkr,
                      }) => ({
                        productId: offer.productId,
                        name: offer.product.name,
                        sku: offer.shopSku,
                        brand: offer.product.brand,
                        manufacturerPartNumber: offer.product.mpn,
                        unitsPerPack,
                        qty: item.qty,
                        customerUnitPriceLkr: offer.product.salePriceLkr,
                        customerLineTotalLkr,
                        lineBasePayoutLkr,
                        linePlatformGrossMarginLkr:
                          customerLineTotalLkr - lineBasePayoutLkr,
                      })
                    ),
                  },
                };
              }),
            },
            bankSlip:
              bankTransfer && parsedSlip && bankReference
                ? {
                    create: {
                      id: slipId,
                      orderNumber,
                      customerName: details.fullName,
                      customerPhone: details.phone,
                      depositBankName: process.env.NEXT_PUBLIC_SPARESELL_BANK_NAME!,
                      depositAmountLkr: 0,
                      expectedOrderTotalLkr: totalLkr,
                      bankReference,
                      slipFileUrl: `/api/v1/payments/slips/${slipId}/file`,
                      slipFileName: parsedSlip.fileName,
                      fileMimeType: parsedSlip.mimeType,
                      fileSizeBytes: parsedSlip.size,
                      slipFileBytes: new Uint8Array(parsedSlip.bytes),
                      isDuplicateReference: Boolean(duplicate),
                      verificationStatus: duplicate
                        ? 'SUSPECTED_FRAUD'
                        : 'PENDING_REVIEW',
                    },
                  }
                : undefined,
          },
          include: orderInclude,
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );

    const formatted = receipt(order);
    if (order.customerEmail) {
      const tpl = orderConfirmationEmail({
        orderNumber: order.orderNumber,
        customerName: order.customerName,
        totalLkr: order.totalLkr,
        paymentMethod: order.paymentMethod,
        deliveryDistrict: order.deliveryDistrict,
        etaLabel:
          formatted.estimatedDeliveryLabel ?? `${order.deliveryDistrict} courier`,
        trackingUrl: `${request.nextUrl.origin}/orders`,
      });
      await sendTransactionalEmail({
        to: order.customerEmail,
        ...tpl,
        entityId: order.id,
      });
    }

    return NextResponse.json({ order: formatted }, { status: 201 });
  } catch (error) {
    if (error instanceof CheckoutError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    if (error instanceof SyntaxError || error instanceof TypeError) {
      return NextResponse.json(
        { error: 'Invalid checkout request' },
        { status: 400 }
      );
    }
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      ['P2002', 'P2034'].includes(error.code)
    ) {
      return NextResponse.json(
        { error: 'Checkout changed concurrently. Retry the same checkout.' },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: 'Checkout temporarily unavailable' },
      { status: 503 }
    );
  }
}
