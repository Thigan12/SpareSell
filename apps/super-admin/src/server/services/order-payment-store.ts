import type {
  AdminSubOrder,
  BankSlipRecord,
  BankSlipRejectionReason,
  BankSlipVerificationStatus,
  DuplicateReferenceIndexEntry,
  MasterCustomerOrder,
  MasterPaymentStatus,
  SuperAdminSessionUser,
} from '@sparesell/shared';
import { auditService } from './audit-service';

const INITIAL_DUPLICATE_INDEX: Record<string, DuplicateReferenceIndexEntry> = {
  'BOC-TXN-984421': {
    referenceNumber: 'BOC-TXN-984421',
    firstSeenOrderNumber: 'ORD-2026-8710',
    firstSeenOrderId: 'ord-8710',
    firstSeenTimestamp: '2026-11-25T14:30:00.000Z',
    timesEncountered: 2,
    associatedOrderNumbers: ['ORD-2026-8710', 'ORD-2026-8893'],
  },
  'CBC-CDM-449102': {
    referenceNumber: 'CBC-CDM-449102',
    firstSeenOrderNumber: 'ORD-2026-8891',
    firstSeenOrderId: 'ord-8891',
    firstSeenTimestamp: '2026-11-28T09:12:00.000Z',
    timesEncountered: 1,
    associatedOrderNumbers: ['ORD-2026-8891'],
  },
  'HNB-ONLINE-782190': {
    referenceNumber: 'HNB-ONLINE-782190',
    firstSeenOrderNumber: 'ORD-2026-8892',
    firstSeenOrderId: 'ord-8892',
    firstSeenTimestamp: '2026-11-28T09:40:00.000Z',
    timesEncountered: 1,
    associatedOrderNumbers: ['ORD-2026-8892'],
  },
};

const INITIAL_SLIP_RECORDS: BankSlipRecord[] = [
  {
    id: 'slip-ord-8891',
    orderId: 'ord-8891',
    orderNumber: 'ORD-2026-8891',
    customerName: 'Kavinda Perera',
    customerPhone: '0771234567',
    depositBankName: 'Commercial Bank of Ceylon (Bambalapitiya)',
    depositAmountLkr: 28450,
    expectedOrderTotalLkr: 28450,
    bankReference: 'CBC-CDM-449102',
    slipFileUrl: '/images/slips/slip-cbc-28450.jpg',
    slipFileName: 'combank_deposit_slip_449102.jpg',
    fileMimeType: 'image/jpeg',
    fileSizeBytes: 342190,
    verificationStatus: 'PENDING_REVIEW',
    isDuplicateReference: false,
    uploadedAt: '2026-11-28T09:12:00.000Z',
  },
  {
    id: 'slip-ord-8892',
    orderId: 'ord-8892',
    orderNumber: 'ORD-2026-8892',
    customerName: 'Sunil Weerakkody',
    customerPhone: '0719876543',
    depositBankName: 'Hatton National Bank (HNB Kandy City)',
    depositAmountLkr: 15600,
    expectedOrderTotalLkr: 15600,
    bankReference: 'HNB-ONLINE-782190',
    slipFileUrl: '/images/slips/slip-hnb-15600.jpg',
    slipFileName: 'hnb_transfer_receipt.jpg',
    fileMimeType: 'image/jpeg',
    fileSizeBytes: 289410,
    verificationStatus: 'PENDING_REVIEW',
    isDuplicateReference: false,
    uploadedAt: '2026-11-28T09:40:00.000Z',
  },
  {
    id: 'slip-ord-8893',
    orderId: 'ord-8893',
    orderNumber: 'ORD-2026-8893',
    customerName: 'Roshan De Silva',
    customerPhone: '0754433221',
    depositBankName: 'Bank of Ceylon (BOC Pettah)',
    depositAmountLkr: 24500,
    expectedOrderTotalLkr: 24500,
    bankReference: 'BOC-TXN-984421',
    slipFileUrl: '/images/slips/slip-boc-fraud.jpg',
    slipFileName: 'boc_slip_tampered.jpg',
    fileMimeType: 'image/jpeg',
    fileSizeBytes: 412000,
    verificationStatus: 'SUSPECTED_FRAUD',
    isDuplicateReference: true,
    matchedOrderNumbers: ['ORD-2026-8710'],
    rejectionReason: 'DUPLICATE_REFERENCE_NUMBER',
    rejectionNotes:
      'CRITICAL FRAUD WARNING: Reference BOC-TXN-984421 was already approved on Order ORD-2026-8710 on 2026-11-25. Do not release stock.',
    uploadedAt: '2026-11-28T10:05:00.000Z',
  },
];

const INITIAL_ORDERS: MasterCustomerOrder[] = [
  {
    id: 'ord-8891',
    orderNumber: 'ORD-2026-8891',
    customerName: 'Kavinda Perera',
    customerPhone: '0771234567',
    customerEmail: 'kavinda.p@gmail.com',
    deliveryAddress: '42/3 Galle Road, Bambalapitiya',
    deliveryDistrict: 'Colombo',
    deliveryPostalCode: '00400',
    deliveryNotes: 'Please ring bell at gate, deliver before 5 PM',
    paymentMethod: 'BANK_SLIP',
    paymentStatus: 'AWAITING_SLIP_VERIFICATION',
    subtotalLkr: 27950,
    deliveryFeeLkr: 500,
    totalLkr: 28450,
    bankSlipRecordId: 'slip-ord-8891',
    isCrossDockConsolidation: true,
    createdAt: '2026-11-28T09:10:00.000Z',
    updatedAt: '2026-11-28T09:12:00.000Z',
    subOrders: [
      {
        id: 'sub-8891-cgm',
        subOrderNumber: 'SUB-8891-CGM',
        masterOrderId: 'ord-8891',
        fulfillmentType: 'PARTNER_SHOP',
        shopId: 'SHP-01',
        shopName: 'Colombo Genuine Motors',
        shopCity: 'Pettah',
        status: 'PENDING_APPROVAL',
        customerSubtotalLkr: 20700,
        basePayoutTotalLkr: 17200,
        platformGrossMarginLkr: 3500,
        assignedAt: '2026-11-28T09:10:00.000Z',
        updatedAt: '2026-11-28T09:10:00.000Z',
        items: [
          {
            productId: 'prod-denso-oil-01',
            sku: 'FLT-TOY-001',
            name: 'Denso Oil Filter Toyota (1NZ-FE / 2NZ-FE)',
            brand: 'Denso',
            qty: 1,
            customerUnitPriceLkr: 2200,
            customerLineTotalLkr: 2200,
            shopBaseUnitCostLkr: 2400,
            lineBasePayoutLkr: 2400,
            linePlatformGrossMarginLkr: -200,
          },
          {
            productId: 'prod-denso-spark-03',
            sku: 'IGN-DEN-003',
            name: 'Denso Iridium Tough Spark Plugs (Pack of 4)',
            brand: 'Denso',
            qty: 1,
            customerUnitPriceLkr: 18500,
            customerLineTotalLkr: 18500,
            shopBaseUnitCostLkr: 14800,
            lineBasePayoutLkr: 14800,
            linePlatformGrossMarginLkr: 3700,
          },
        ],
      },
      {
        id: 'sub-8891-jas',
        subOrderNumber: 'SUB-8891-JAS',
        masterOrderId: 'ord-8891',
        fulfillmentType: 'PARTNER_SHOP',
        shopId: 'SHP-02',
        shopName: 'Jaffna Auto Spares',
        shopCity: 'Jaffna',
        status: 'PENDING_APPROVAL',
        customerSubtotalLkr: 7250,
        basePayoutTotalLkr: 5900,
        platformGrossMarginLkr: 1350,
        assignedAt: '2026-11-28T09:10:00.000Z',
        updatedAt: '2026-11-28T09:10:00.000Z',
        items: [
          {
            productId: 'prod-osram-led-05',
            sku: 'LGT-OSR-005',
            name: 'Osram LEDriving FOG PL Projector Lamp Set',
            brand: 'Osram',
            qty: 1,
            customerUnitPriceLkr: 7250,
            customerLineTotalLkr: 7250,
            shopBaseUnitCostLkr: 5900,
            lineBasePayoutLkr: 5900,
            linePlatformGrossMarginLkr: 1350,
          },
        ],
      },
    ],
  },
  {
    id: 'ord-8892',
    orderNumber: 'ORD-2026-8892',
    customerName: 'Sunil Weerakkody',
    customerPhone: '0719876543',
    customerEmail: 'sunil.w@gmail.com',
    deliveryAddress: '15 Peradeniya Road',
    deliveryDistrict: 'Kandy',
    deliveryPostalCode: '20000',
    deliveryNotes: 'Call before delivery',
    paymentMethod: 'BANK_SLIP',
    paymentStatus: 'AWAITING_SLIP_VERIFICATION',
    subtotalLkr: 15000,
    deliveryFeeLkr: 600,
    totalLkr: 15600,
    bankSlipRecordId: 'slip-ord-8892',
    isCrossDockConsolidation: false,
    createdAt: '2026-11-28T09:35:00.000Z',
    updatedAt: '2026-11-28T09:40:00.000Z',
    subOrders: [
      {
        id: 'sub-8892-kas',
        subOrderNumber: 'SUB-8892-KAS',
        masterOrderId: 'ord-8892',
        fulfillmentType: 'PARTNER_SHOP',
        shopId: 'SHP-03',
        shopName: 'Kandy Auto Spares',
        shopCity: 'Kandy',
        status: 'PENDING_APPROVAL',
        customerSubtotalLkr: 15000,
        basePayoutTotalLkr: 14500,
        platformGrossMarginLkr: 500,
        assignedAt: '2026-11-28T09:35:00.000Z',
        updatedAt: '2026-11-28T09:35:00.000Z',
        items: [
          {
            productId: 'prod-brembo-pad-02',
            sku: 'BRK-BREM-02',
            name: 'Brembo Ceramic Front Brake Pads Set',
            brand: 'Brembo',
            qty: 1,
            customerUnitPriceLkr: 15000,
            customerLineTotalLkr: 15000,
            shopBaseUnitCostLkr: 14500,
            lineBasePayoutLkr: 14500,
            linePlatformGrossMarginLkr: 500,
          },
        ],
      },
    ],
  },
  {
    id: 'ord-8893',
    orderNumber: 'ORD-2026-8893',
    customerName: 'Roshan De Silva',
    customerPhone: '0754433221',
    customerEmail: 'roshan.ds@outlook.com',
    deliveryAddress: '88 Negombo Road, Wattala',
    deliveryDistrict: 'Gampaha',
    deliveryPostalCode: '11300',
    deliveryNotes: 'Suspicious duplicate slip submission',
    paymentMethod: 'BANK_SLIP',
    paymentStatus: 'AWAITING_SLIP_VERIFICATION',
    subtotalLkr: 24000,
    deliveryFeeLkr: 500,
    totalLkr: 24500,
    bankSlipRecordId: 'slip-ord-8893',
    isCrossDockConsolidation: false,
    createdAt: '2026-11-28T10:00:00.000Z',
    updatedAt: '2026-11-28T10:05:00.000Z',
    subOrders: [
      {
        id: 'sub-8893-cgm',
        subOrderNumber: 'SUB-8893-CGM',
        masterOrderId: 'ord-8893',
        fulfillmentType: 'PARTNER_SHOP',
        shopId: 'SHP-01',
        shopName: 'Colombo Genuine Motors',
        shopCity: 'Pettah',
        status: 'PENDING_APPROVAL',
        customerSubtotalLkr: 24000,
        basePayoutTotalLkr: 24500,
        platformGrossMarginLkr: -500,
        assignedAt: '2026-11-28T10:00:00.000Z',
        updatedAt: '2026-11-28T10:00:00.000Z',
        items: [
          {
            productId: 'prod-amaron-bat-04',
            sku: 'BAT-AMR-004',
            name: 'Amaron Hi-Life Pro 40B20L Automotive Battery',
            brand: 'Amaron',
            qty: 1,
            customerUnitPriceLkr: 24000,
            customerLineTotalLkr: 24000,
            shopBaseUnitCostLkr: 24500,
            lineBasePayoutLkr: 24500,
            linePlatformGrossMarginLkr: -500,
          },
        ],
      },
    ],
  },
  {
    id: 'ord-8894',
    orderNumber: 'ORD-2026-8894',
    customerName: 'Dhanushka Bandara',
    customerPhone: '0728899001',
    customerEmail: 'dhanushka.b@slt.lk',
    deliveryAddress: '12 Kandy Road, Mawathagama',
    deliveryDistrict: 'Kurunegala',
    deliveryPostalCode: '60000',
    deliveryNotes: 'Call before dispatch to confirm presence at garage',
    paymentMethod: 'COD',
    paymentStatus: 'COD_PENDING_CONFIRMATION',
    subtotalLkr: 18500,
    deliveryFeeLkr: 750,
    totalLkr: 19250,
    isCrossDockConsolidation: false,
    createdAt: '2026-11-28T10:20:00.000Z',
    updatedAt: '2026-11-28T10:20:00.000Z',
    subOrders: [
      {
        id: 'sub-8894-cgm',
        subOrderNumber: 'SUB-8894-CGM',
        masterOrderId: 'ord-8894',
        fulfillmentType: 'PARTNER_SHOP',
        shopId: 'SHP-01',
        shopName: 'Colombo Genuine Motors',
        shopCity: 'Pettah',
        status: 'PENDING_APPROVAL',
        customerSubtotalLkr: 18500,
        basePayoutTotalLkr: 14800,
        platformGrossMarginLkr: 3700,
        assignedAt: '2026-11-28T10:20:00.000Z',
        updatedAt: '2026-11-28T10:20:00.000Z',
        items: [
          {
            productId: 'prod-denso-spark-03',
            sku: 'IGN-DEN-003',
            name: 'Denso Iridium Tough Spark Plugs (Pack of 4)',
            brand: 'Denso',
            qty: 1,
            customerUnitPriceLkr: 18500,
            customerLineTotalLkr: 18500,
            shopBaseUnitCostLkr: 14800,
            lineBasePayoutLkr: 14800,
            linePlatformGrossMarginLkr: 3700,
          },
        ],
      },
    ],
  },
];

class OrderPaymentStore {
  private duplicateIndex: Record<string, DuplicateReferenceIndexEntry> = {
    ...INITIAL_DUPLICATE_INDEX,
  };
  private slips: BankSlipRecord[] = [...INITIAL_SLIP_RECORDS];
  private orders: MasterCustomerOrder[] = [...INITIAL_ORDERS];

  // -------------------------------------------------------------------------
  // Bank Slip Methods
  // -------------------------------------------------------------------------

  public getAllSlips(filters?: {
    status?: BankSlipVerificationStatus;
    search?: string;
  }): BankSlipRecord[] {
    let list = [...this.slips];

    if (filters?.status) {
      list = list.filter((s) => s.verificationStatus === filters.status);
    }

    if (filters?.search && filters.search.trim()) {
      const q = filters.search.trim().toLowerCase();
      list = list.filter(
        (s) =>
          s.orderNumber.toLowerCase().includes(q) ||
          s.customerName.toLowerCase().includes(q) ||
          s.customerPhone.includes(q) ||
          s.bankReference.toLowerCase().includes(q) ||
          s.depositBankName.toLowerCase().includes(q)
      );
    }

    return list.sort(
      (a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()
    );
  }

  public getSlipById(id: string): BankSlipRecord | null {
    return this.slips.find((s) => s.id === id) ?? null;
  }

  public getSlipByOrderId(orderId: string): BankSlipRecord | null {
    return this.slips.find((s) => s.orderId === orderId) ?? null;
  }

  public getPaymentSummary(): {
    pendingSlipsCount: number;
    approvedSlipsCount: number;
    rejectedSlipsCount: number;
    suspectedFraudCount: number;
    pendingCodCount: number;
    confirmedCodCount: number;
  } {
    return {
      pendingSlipsCount: this.slips.filter((s) => s.verificationStatus === 'PENDING_REVIEW').length,
      approvedSlipsCount: this.slips.filter((s) => s.verificationStatus === 'APPROVED').length,
      rejectedSlipsCount: this.slips.filter((s) => s.verificationStatus === 'REJECTED').length,
      suspectedFraudCount: this.slips.filter((s) => s.verificationStatus === 'SUSPECTED_FRAUD').length,
      pendingCodCount: this.orders.filter((o) => o.paymentStatus === 'COD_PENDING_CONFIRMATION').length,
      confirmedCodCount: this.orders.filter((o) => o.paymentStatus === 'COD_CONFIRMED').length,
    };
  }

  public approveBankSlip(
    slipId: string,
    user: SuperAdminSessionUser,
    ipAddress?: string
  ): { slip: BankSlipRecord; order: MasterCustomerOrder } {
    const slip = this.getSlipById(slipId);
    if (!slip) throw new Error(`Bank slip record ${slipId} not found`);

    const order = this.getOrderById(slip.orderId);
    if (!order) throw new Error(`Associated order ${slip.orderId} not found`);

    const now = new Date().toISOString();

    // 1. Update slip
    slip.verificationStatus = 'APPROVED';
    slip.verifiedBy = user.userId;
    slip.verifiedByName = user.name;
    slip.verifiedAt = now;

    // 2. Update order
    order.paymentStatus = 'SLIP_APPROVED';
    order.updatedAt = now;

    // 3. Release reserved stock & transition sub-orders
    order.subOrders.forEach((sub) => {
      if (sub.status !== 'PENDING_APPROVAL') return;
      sub.status = 'ROUTED_TO_SHOP';
      sub.updatedAt = now;
    });

    // 4. Update duplicate index
    if (!this.duplicateIndex[slip.bankReference]) {
      this.duplicateIndex[slip.bankReference] = {
        referenceNumber: slip.bankReference,
        firstSeenOrderNumber: order.orderNumber,
        firstSeenOrderId: order.id,
        firstSeenTimestamp: now,
        timesEncountered: 1,
        associatedOrderNumbers: [order.orderNumber],
      };
    }

    // 5. Audit Log
    auditService.recordLog({
      actor: user,
      action: 'BANK_SLIP_APPROVE',
      entityType: 'PAYMENT',
      entityId: slip.id,
      summary: `Approved bank slip for ${order.orderNumber} (Ref: ${slip.bankReference}, Amount: Rs. ${slip.depositAmountLkr.toLocaleString()}). Released stock to partner shops.`,
      ipAddress,
      diff: {
        verificationStatus: { before: 'PENDING_REVIEW', after: 'APPROVED' },
        paymentStatus: { before: 'AWAITING_SLIP_VERIFICATION', after: 'SLIP_APPROVED' },
      },
    });

    return { slip, order };
  }

  public rejectBankSlip(
    slipId: string,
    reason: BankSlipRejectionReason,
    notes: string,
    user: SuperAdminSessionUser,
    ipAddress?: string
  ): { slip: BankSlipRecord; order: MasterCustomerOrder; customerReuploadUrl: string } {
    const slip = this.getSlipById(slipId);
    if (!slip) throw new Error(`Bank slip record ${slipId} not found`);

    const order = this.getOrderById(slip.orderId);
    if (!order) throw new Error(`Associated order ${slip.orderId} not found`);

    const now = new Date().toISOString();

    // 1. Update slip
    slip.verificationStatus = reason === 'DUPLICATE_REFERENCE_NUMBER' ? 'SUSPECTED_FRAUD' : 'REJECTED';
    slip.rejectionReason = reason;
    slip.rejectionNotes = notes;
    slip.verifiedBy = user.userId;
    slip.verifiedByName = user.name;
    slip.verifiedAt = now;

    // 2. Update order
    order.paymentStatus = 'SLIP_REJECTED';
    order.updatedAt = now;

    // 3. Sub-orders cancelled / held
    order.subOrders.forEach((sub) => {
      sub.status = 'CANCELLED';
      sub.updatedAt = now;
    });

    const customerReuploadUrl = `/checkout/reupload-slip?order=${order.orderNumber}&ref=${slip.id}`;

    // 4. Audit Log
    auditService.recordLog({
      actor: user,
      action: 'BANK_SLIP_REJECT',
      entityType: 'PAYMENT',
      entityId: slip.id,
      summary: `Rejected bank slip for ${order.orderNumber} (Reason: ${reason}). Notes: ${notes}`,
      ipAddress,
      diff: {
        verificationStatus: { before: 'PENDING_REVIEW', after: slip.verificationStatus },
        paymentStatus: { before: 'AWAITING_SLIP_VERIFICATION', after: 'SLIP_REJECTED' },
        rejectionReason: { before: null, after: reason },
      },
    });

    return { slip, order, customerReuploadUrl };
  }

  // -------------------------------------------------------------------------
  // COD Confirmation Methods
  // -------------------------------------------------------------------------

  public confirmCodOrder(
    orderId: string,
    user: SuperAdminSessionUser,
    ipAddress?: string,
    notes?: string
  ): MasterCustomerOrder {
    const order = this.getOrderById(orderId);
    if (!order) throw new Error(`Order ${orderId} not found`);

    if (order.paymentMethod !== 'COD') {
      throw new Error(`Order ${orderId} is not a COD order`);
    }

    const now = new Date().toISOString();
    order.paymentStatus = 'COD_CONFIRMED';
    order.updatedAt = now;

    order.subOrders.forEach((sub) => {
      if (sub.status !== 'PENDING_APPROVAL') return;
      sub.status = 'ROUTED_TO_SHOP';
      sub.updatedAt = now;
    });

    auditService.recordLog({
      actor: user,
      action: 'COD_ORDER_CONFIRM',
      entityType: 'ORDER',
      entityId: order.id,
      summary: `Confirmed COD order for customer ${order.customerName} (${order.customerPhone}) for delivery in ${order.deliveryDistrict}. Authorized dispatch.${notes ? ' Note: ' + notes : ''}`,
      ipAddress,
      diff: {
        paymentStatus: { before: 'COD_PENDING_CONFIRMATION', after: 'COD_CONFIRMED' },
      },
    });

    return order;
  }

  // -------------------------------------------------------------------------
  // Order Management Methods
  // -------------------------------------------------------------------------

  public getAllOrders(filters?: {
    paymentStatus?: MasterPaymentStatus;
    search?: string;
  }): MasterCustomerOrder[] {
    let list = [...this.orders];

    if (filters?.paymentStatus) {
      list = list.filter((o) => o.paymentStatus === filters.paymentStatus);
    }

    if (filters?.search && filters.search.trim()) {
      const q = filters.search.trim().toLowerCase();
      list = list.filter(
        (o) =>
          o.orderNumber.toLowerCase().includes(q) ||
          o.customerName.toLowerCase().includes(q) ||
          o.customerPhone.includes(q) ||
          o.deliveryDistrict.toLowerCase().includes(q)
      );
    }

    return list.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  public getOrderById(id: string): MasterCustomerOrder | null {
    return this.orders.find((o) => o.id === id) ?? null;
  }

  public getOrderByNumber(orderNumber: string): MasterCustomerOrder | null {
    return this.orders.find((o) => o.orderNumber === orderNumber) ?? null;
  }

  public validateSubOrderTransition(subOrderId: string, status: AdminSubOrder['status']): void {
    const transitions: Record<AdminSubOrder['status'], AdminSubOrder['status'][]> = {
      PENDING_APPROVAL: ['CANCELLED'],
      ROUTED_TO_SHOP: ['PACKING', 'CANCELLED'],
      PACKING: ['READY_FOR_COURIER', 'CANCELLED'],
      READY_FOR_COURIER: ['CROSS_DOCK_TRANSIT', 'DISPATCHED', 'CANCELLED'],
      CROSS_DOCK_TRANSIT: ['AT_CENTRAL_HUB'],
      AT_CENTRAL_HUB: ['READY_FOR_COURIER', 'DISPATCHED'],
      DISPATCHED: ['DELIVERED'],
      DELIVERED: [],
      CANCELLED: [],
    };
    for (const order of this.orders) {
      const sub = order.subOrders.find((entry) => entry.id === subOrderId);
      if (!sub) continue;
      const approved = ['SLIP_APPROVED', 'COD_CONFIRMED', 'PAID_ONLINE'].includes(order.paymentStatus);
      if ((!approved && status !== 'CANCELLED') ||
          (sub.status !== status && !transitions[sub.status].includes(status))) {
        throw new Error(`Cannot move sub-order from ${sub.status} to ${status}`);
      }
      return;
    }
    throw new Error(`Sub-order ${subOrderId} not found`);
  }

  public updateSubOrderStatus(
    subOrderId: string,
    newStatus: AdminSubOrder['status'],
    user: SuperAdminSessionUser,
    ipAddress?: string,
    courierPartner?: string,
    waybillCode?: string
  ): AdminSubOrder {
    this.validateSubOrderTransition(subOrderId, newStatus);
    for (const order of this.orders) {
      const sub = order.subOrders.find((s) => s.id === subOrderId);
      if (sub) {
        const prevStatus = sub.status;
        const previousWaybill = sub.waybillCode;
        sub.status = newStatus;
        sub.updatedAt = new Date().toISOString();
        if (courierPartner) sub.courierPartner = courierPartner;
        if (waybillCode) sub.waybillCode = waybillCode;

        auditService.recordLog({
          actor: user,
          action: 'SUB_ORDER_STATUS_UPDATE',
          entityType: 'SUB_ORDER',
          entityId: sub.id,
          summary: `Updated sub-order ${sub.subOrderNumber} status from ${prevStatus} to ${newStatus}${waybillCode ? ' (Waybill: ' + waybillCode + ')' : ''}`,
          ipAddress,
          diff: {
            status: { before: prevStatus, after: newStatus },
            ...(waybillCode ? { waybillCode: { before: previousWaybill, after: waybillCode } } : {}),
          },
        });

        return sub;
      }
    }
    throw new Error(`Sub-order ${subOrderId} not found`);
  }
}

export const orderPaymentStore = new OrderPaymentStore();
