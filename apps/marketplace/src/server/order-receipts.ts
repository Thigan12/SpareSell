import type { Prisma } from '@sparesell/database';
import {
  formatLkr,
  getDistrictDeliveryQuote,
  getParcelNextStep,
  type CustomerOrder,
} from '@sparesell/shared';

export const orderInclude = {
  subOrders: { include: { shop: true, items: true } },
  bankSlip: {
    select: {
      bankReference: true,
      slipFileName: true,
      rejectionReason: true,
      rejectionNotes: true,
    },
  },
} satisfies Prisma.MasterCustomerOrderInclude;

export function receipt(
  order: Prisma.MasterCustomerOrderGetPayload<{ include: typeof orderInclude }>
): CustomerOrder {
  const paymentStatus: CustomerOrder['paymentStatus'] =
    order.paymentStatus === 'SLIP_APPROVED'
      ? 'PAYMENT_CONFIRMED'
      : order.paymentStatus === 'COD_CONFIRMED'
      ? 'COD_CONFIRMED'
      : order.paymentStatus === 'SLIP_REJECTED'
      ? 'SLIP_REJECTED'
      : order.paymentStatus === 'CANCELLED'
      ? 'CANCELLED'
      : order.paymentMethod === 'BANK_TRANSFER'
      ? 'AWAITING_SLIP_VERIFICATION'
      : 'COD_PENDING_CONFIRMATION';

  const paymentMethod: CustomerOrder['paymentMethod'] =
    order.paymentMethod === 'BANK_TRANSFER' ? 'BANK_SLIP' : 'COD';

  const deliveryQuote = getDistrictDeliveryQuote(
    order.deliveryDistrict,
    order.subOrders.length || 1,
    order.createdAt
  );

  return {
    orderNumber: order.orderNumber,
    trackingKey: order.marketplaceCustomerId
      ? undefined
      : order.checkoutKey ?? undefined,
    date: order.createdAt.toISOString().slice(0, 10),
    paymentMethod,
    paymentStatus,
    bankReference: order.bankSlip?.bankReference,
    slipFileName: order.bankSlip?.slipFileName,
    rejectionReason: order.bankSlip?.rejectionReason ?? undefined,
    rejectionNotes: order.bankSlip?.rejectionNotes ?? undefined,
    expiresAt: order.expiresAt?.toISOString(),
    cancelledReason: order.cancelledReason ?? undefined,
    deliveryDistrict: order.deliveryDistrict,
    subtotalLkr: order.subtotalLkr,
    deliveryFeeLkr: order.deliveryFeeLkr,
    estimatedDeliveryLabel: deliveryQuote?.etaLabel,
    totalLkr: order.totalLkr,
    subOrders: order.subOrders.map((sub) => ({
      merchantOrderId: sub.subOrderNumber,
      shopName: sub.shop.name,
      fulfillmentLabel: 'Partner Shop → SpareSell Courier',
      status:
        sub.status === 'DELIVERED' || sub.status === 'CANCELLED'
          ? sub.status
          : ['DISPATCHED', 'CROSS_DOCK_TRANSIT'].includes(sub.status)
          ? 'IN_TRANSIT'
          : ['READY_FOR_COURIER', 'AT_CENTRAL_HUB'].includes(sub.status)
          ? 'PACKED'
          : 'PROCESSING',
      nextStep: getParcelNextStep(sub.status, paymentStatus, paymentMethod),
      courierPartner: sub.courierPartner ?? undefined,
      waybillCode: sub.waybillCode ?? undefined,
      items: sub.items.map((line) => ({
        id: line.id,
        name: line.name,
        sku: line.sku,
        quantity: line.qty,
      })),
      itemsSummary: sub.items
        .map(
          (line) =>
            `${line.qty}x ${line.name} (${formatLkr(line.customerLineTotalLkr)})`
        )
        .join(' • '),
    })),
  };
}
