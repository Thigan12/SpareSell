import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import {
  orderConfirmationEmail,
  Prisma,
  prisma,
  sendTransactionalEmail,
} from '@sparesell/database';
import { slipReplacementSchema } from '@sparesell/shared';
import {
  getCustomerAccountId,
  isSameOriginRequest,
} from '@/server/customer-session';
import { orderInclude, receipt } from '@/server/order-receipts';
import {
  isBankTransferConfigured,
  parseBankSlipUpload,
} from '@/server/slip-upload';

const PENDING_RESERVATION_TTL_MS = 48 * 60 * 60 * 1000;

class ReplaceSlipError extends Error {
  status: number;
  constructor(message: string, status = 409) {
    super(message);
    this.status = status;
  }
}

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
  }
  if (!isBankTransferConfigured()) {
    return NextResponse.json(
      { error: 'Bank transfers are unavailable' },
      { status: 503 }
    );
  }
  const contentLength = Number(request.headers.get('content-length'));
  if (contentLength > 6 * 1024 * 1024) {
    return NextResponse.json(
      { error: 'Bank slip upload is too large' },
      { status: 413 }
    );
  }

  try {
    const form = await request.formData();
    const slip = form.get('slip');
    const file = slip && typeof slip !== 'string' ? slip : undefined;
    const parsed = slipReplacementSchema.safeParse({
      orderNumber: form.get('orderNumber'),
      trackingKey: form.get('trackingKey') || undefined,
      bankReference: form.get('bankReference'),
      slipFileName: file?.name,
    });
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid replacement slip request' },
        { status: 400 }
      );
    }

    const upload = await parseBankSlipUpload(file);
    if (!upload.ok) {
      return NextResponse.json({ error: upload.error }, { status: 400 });
    }

    const customerId = await getCustomerAccountId(request);
    const { orderNumber, trackingKey } = parsed.data;
    if (!customerId && !trackingKey) {
      return NextResponse.json(
        { error: 'Sign in or provide your private guest tracking key' },
        { status: 401 }
      );
    }

    const bankReference = parsed.data.bankReference.toUpperCase();
    const updatedOrder = await prisma.$transaction(
      async (tx) => {
        const existing = await tx.masterCustomerOrder.findFirst({
          where: {
            orderNumber,
            OR: [
              ...(customerId ? [{ marketplaceCustomerId: customerId }] : []),
              ...(trackingKey
                ? [{ checkoutKey: trackingKey, marketplaceCustomerId: null }]
                : []),
            ],
          },
          include: orderInclude,
        });

        if (!existing) {
          throw new ReplaceSlipError('Order could not be verified', 404);
        }
        if (existing.paymentMethod !== 'BANK_TRANSFER') {
          throw new ReplaceSlipError('This order does not use bank transfer');
        }
        if (existing.paymentStatus !== 'SLIP_REJECTED') {
          throw new ReplaceSlipError(
            'Replacement slips can only be uploaded after a slip is rejected'
          );
        }

        // Re-reserve stock for all order lines because rejection released the earlier reservation
        const lines = existing.subOrders
          .flatMap((sub) =>
            sub.items.map((item) => ({
              shopId: sub.shopId,
              productId: item.productId,
              qty: item.qty,
              name: item.name,
            }))
          )
          .sort(
            (a, b) =>
              a.shopId.localeCompare(b.shopId) ||
              a.productId.localeCompare(b.productId)
          );

        for (const line of lines) {
          const reserved = await tx.shopPartOffer.updateMany({
            where: {
              productId: line.productId,
              shopId: line.shopId,
              stockQty: { gte: line.qty },
            },
            data: { stockQty: { decrement: line.qty } },
          });
          if (!reserved.count) {
            throw new ReplaceSlipError(
              `"${line.name}" no longer has sufficient stock to re-reserve this order`
            );
          }
        }

        const duplicate = await tx.bankSlipRecord.findFirst({
          where: {
            bankReference,
            NOT: { orderId: existing.id },
          },
          select: { id: true },
        });
        const newStatus = duplicate ? 'SUSPECTED_FRAUD' : 'PENDING_REVIEW';

        if (existing.bankSlip) {
          await tx.bankSlipRecord.update({
            where: { orderId: existing.id },
            data: {
              bankReference,
              slipFileName: upload.fileName,
              fileMimeType: upload.mimeType,
              fileSizeBytes: upload.size,
              slipFileBytes: new Uint8Array(upload.bytes),
              isDuplicateReference: Boolean(duplicate),
              verificationStatus: newStatus,
              rejectionReason: null,
              rejectionNotes: null,
              verifiedBy: null,
              verifiedAt: null,
              uploadedAt: new Date(),
            },
          });
        } else {
          const slipId = randomUUID();
          await tx.bankSlipRecord.create({
            data: {
              id: slipId,
              orderId: existing.id,
              orderNumber: existing.orderNumber,
              customerName: existing.customerName,
              customerPhone: existing.customerPhone,
              depositBankName: process.env.NEXT_PUBLIC_SPARESELL_BANK_NAME!,
              depositAmountLkr: 0,
              expectedOrderTotalLkr: existing.totalLkr,
              bankReference,
              slipFileUrl: `/api/v1/payments/slips/${slipId}/file`,
              slipFileName: upload.fileName,
              fileMimeType: upload.mimeType,
              fileSizeBytes: upload.size,
              slipFileBytes: new Uint8Array(upload.bytes),
              isDuplicateReference: Boolean(duplicate),
              verificationStatus: newStatus,
            },
          });
        }

        await tx.adminSubOrder.updateMany({
          where: { masterOrderId: existing.id, status: 'CANCELLED' },
          data: { status: 'PENDING_APPROVAL' },
        });

        return tx.masterCustomerOrder.update({
          where: { id: existing.id },
          data: {
            paymentStatus: 'AWAITING_SLIP_VERIFICATION',
            expiresAt: new Date(Date.now() + PENDING_RESERVATION_TTL_MS),
            cancelledReason: null,
          },
          include: orderInclude,
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );

    const formatted = receipt(updatedOrder);
    if (updatedOrder.customerEmail) {
      const tpl = orderConfirmationEmail({
        orderNumber: updatedOrder.orderNumber,
        customerName: updatedOrder.customerName,
        totalLkr: updatedOrder.totalLkr,
        paymentMethod: updatedOrder.paymentMethod,
        deliveryDistrict: updatedOrder.deliveryDistrict,
        etaLabel:
          formatted.estimatedDeliveryLabel ??
          `${updatedOrder.deliveryDistrict} courier`,
        trackingUrl: `${request.nextUrl.origin}/orders`,
      });
      await sendTransactionalEmail({
        to: updatedOrder.customerEmail,
        ...tpl,
        entityId: updatedOrder.id,
      });
    }

    return NextResponse.json({ order: formatted });
  } catch (error) {
    if (error instanceof ReplaceSlipError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      ['P2002', 'P2034'].includes(error.code)
    ) {
      return NextResponse.json(
        { error: 'Order state changed concurrently. Please refresh and retry.' },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: 'Could not upload replacement bank slip' },
      { status: 503 }
    );
  }
}
