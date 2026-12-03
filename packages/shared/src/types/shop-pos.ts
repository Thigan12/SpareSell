import type { PartCategoryName } from './marketplace';

export type ShopRole = 'SHOP_OWNER' | 'SHOP_CASHIER';

export interface ShopSessionUser {
  userId: string;
  shopId: string;
  shopName: string;
  shopCode: string;
  name: string;
  email: string;
  role: ShopRole;
}

export type PrintFormat = 'THERMAL_80MM' | 'A4_FORMAL';

export interface ShopProfile {
  id: string;
  code: string;
  name: string;
  ownerName: string;
  phone: string;
  address: string;
  city: string;
  brNumber: string;
  vatNumber?: string;
  defaultPrintFormat: PrintFormat;
  onlineSafetyBufferQty: number;
  status: 'ACTIVE' | 'SUSPENDED';
}

export type StockSyncStatus =
  | 'SYNCED'
  | 'LOW_STOCK'
  | 'OUT_OF_STOCK'
  | 'INCOMING_ONLY';

/**
 * Partner Shop Stock Record.
 * Deliberately excludes SpareSell Website E-Commerce Sale Prices and Customer Discounts,
 * which are governed exclusively by SpareSell Super Admin.
 */
export interface ShopStockItem {
  manufacturerPartNumber?: string;
  id: string;
  shopId: string;
  sku: string;
  barcode: string;
  name: string;
  brand: string;
  category: PartCategoryName;
  rackLocation: string;
  vehicleFitmentSummary: string;
  stockQty: number;
  reservedOnlineQty: number;
  lowStockThreshold: number;
  shopBasePriceLkr?: number; // Hidden from SHOP_CASHIER
  counterRetailPriceLkr: number;
  lastArrivalDate: string;
  expectedArrivalDate?: string;
  incomingQty: number;
  syncStatus: StockSyncStatus;
  priceChangeFlaggedForAdmin?: boolean; // Hidden from SHOP_CASHIER
  updatedAt: string;
}

export interface CreateStockInput {
  manufacturerPartNumber?: string;
  sku: string;
  barcode: string;
  name: string;
  brand: string;
  category: PartCategoryName;
  rackLocation: string;
  vehicleFitmentSummary: string;
  stockQty: number;
  lowStockThreshold: number;
  shopBasePriceLkr: number;
  counterRetailPriceLkr: number;
  lastArrivalDate: string;
  expectedArrivalDate?: string;
  incomingQty: number;
  allowBelowBase?: boolean;
}

export type StockAdjustmentReason =
  | 'DAMAGE'
  | 'AUDIT_DISCREPANCY'
  | 'RETURN'
  | 'INTERNAL_USE'
  | 'OTHER';

export interface StockAdjustmentRecord {
  id: string;
  shopId: string;
  stockItemId: string;
  sku: string;
  deltaQty: number;
  previousStockQty: number;
  newStockQty: number;
  reason: StockAdjustmentReason;
  notes?: string;
  adjustedBy: string;
  adjustedByRole: ShopRole;
  createdAt: string;
}

export type ArrivalBatchStatus = 'SCHEDULED' | 'ARRIVED' | 'CANCELLED';

export interface StockArrivalBatch {
  id: string;
  batchCode: string;
  shopId: string;
  stockItemId: string;
  sku: string;
  partName: string;
  supplierName: string;
  qty: number;
  unitBasePriceLkr: number;
  arrivalDate: string;
  status: ArrivalBatchStatus;
  notes?: string;
  createdBy: string;
  createdAt: string;
  receivedAt?: string;
}

export type PosPaymentMode = 'CASH' | 'CARD' | 'BANK_TRANSFER' | 'CREDIT';

export interface PosInvoiceLine {
  stockItemId: string;
  sku: string;
  partName: string;
  qty: number;
  unitPriceLkr: number;
  lineTotalLkr: number;
  discountLkr?: number;
}

export interface PosReturn {
  id: string;
  createdAt: string;
  actorName: string;
  reason: string;
  refundMethod: PosPaymentMode;
  reference?: string;
  lines: Array<{ stockItemId: string; qty: number; restock: boolean; refundLkr: number }>;
  refundLkr: number;
}

export interface PosInvoice {
  returns?: PosReturn[];
  id: string;
  invoiceNumber: string;
  shopId: string;
  shopName: string;
  shopAddress: string;
  shopPhone: string;
  shopBrNumber: string;
  cashierName: string;
  customerName: string;
  customerPhone?: string;
  vehicleReg?: string;
  paymentMode: PosPaymentMode;
  lines: PosInvoiceLine[];
  subtotalLkr: number;
  discountLkr: number;
  grandTotalLkr: number;
  amountTenderedLkr?: number;
  changeDueLkr?: number;
  printFormat: PrintFormat;
  voided?: boolean;
  voidedAt?: string;
  voidReason?: string;
  voidedBy?: string;
  createdAt: string;
}

export type OnlineSubOrderStatus =
  | 'NEW_ORDER'
  | 'PACKING'
  | 'READY_FOR_COURIER'
  | 'HANDED_OVER';

export type OnlineSubOrderPaymentBadge = 'ADMIN_VERIFIED_SLIP' | 'COD_APPROVED';

export interface ShopOnlineSubOrderLine {
  brand?: string;
  manufacturerPartNumber?: string;
  unitsPerPack?: number;
  stockItemId: string;
  sku: string;
  partName: string;
  rackLocation: string;
  qty: number;
  shopBaseUnitLkr?: number; // Hidden from SHOP_CASHIER
  lineBasePayoutLkr?: number; // Hidden from SHOP_CASHIER
}

/**
 * Online Sub-Order routed to a Partner Shop for fulfilment.
 * Displays Shop Base Payout (LKR) to Shop Owner and picking racks; customer website retail price stays hidden.
 */
export interface ShopOnlineSubOrder {
  id: string;
  subOrderNumber: string;
  parentOrderNumber: string;
  shopId: string;
  customerCity: string;
  courierPartner: string;
  waybillCode?: string;
  paymentBadge: OnlineSubOrderPaymentBadge;
  status: OnlineSubOrderStatus;
  lines: ShopOnlineSubOrderLine[];
  shopBasePayoutLkr?: number; // Hidden from SHOP_CASHIER
  assignedAt: string;
  updatedAt: string;
  dispatchDeadline: string;
}

export type AuditLogAction =
  | 'AUTH_LOGIN'
  | 'AUTH_LOCKOUT'
  | 'STOCK_CREATE'
  | 'STOCK_UPDATE'
  | 'STOCK_ADJUST'
  | 'STOCK_CSV_IMPORT'
  | 'ARRIVAL_CREATE'
  | 'ARRIVAL_RECEIVE'
  | 'POS_SALE'
  | 'BILL_PARK'
  | 'INVOICE_VOID'
  | 'POS_RETURN'
  | 'CUSTOMER_CREATE'
  | 'CUSTOMER_UPDATE'
  | 'SUPPLIER_CREATE'
  | 'ONLINE_ORDER_ADVANCE'
  | 'SETTINGS_UPDATE';

export interface AuditLogEntry {
  id: string;
  shopId: string;
  timestamp: string;
  actorId: string;
  actorName: string;
  actorRole: ShopRole;
  action: AuditLogAction;
  entityType:
    | 'STOCK'
    | 'ARRIVAL'
    | 'INVOICE'
    | 'ONLINE_ORDER'
    | 'CUSTOMER'
    | 'SUPPLIER'
    | 'SETTINGS'
    | 'AUTH';
  entityId: string;
  summary: string;
  details?: Record<string, unknown>;
}

export interface ShopCustomer {
  id: string;
  shopId: string;
  name: string;
  phone: string;
  vehicleRegs: string[];
  email?: string;
  address?: string;
  notes?: string;
  outstandingCreditLkr: number;
  totalSpendLkr: number;
  visitCount: number;
  lastVisitDate?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerPurchaseRecord {
  invoiceId: string;
  invoiceNumber: string;
  date: string;
  stockItemId: string;
  sku: string;
  partName: string;
  qty: number;
  unitPriceLkr: number;
  lineTotalLkr: number;
  paymentMode: PosPaymentMode;
  vehicleReg?: string;
}

export interface ParkedPosBill {
  id: string;
  shopId: string;
  label: string;
  customerName: string;
  customerPhone?: string;
  vehicleReg?: string;
  paymentMode: PosPaymentMode;
  discountLkr: number;
  lines: Array<{
    stockItemId: string;
    qty: number;
    unitPriceLkr: number;
    discountLkr?: number;
  }>;
  parkedAt: string;
  parkedBy: string;
}

export interface DailyZReport {
  shopId: string;
  shopName: string;
  reportDate: string; // YYYY-MM-DD
  generatedAt: string;
  grossSalesLkr: number;
  totalDiscountsLkr: number;
  netSalesLkr: number;
  refundsLkr?: number;
  paymentBreakdown: {
    cashLkr: number;
    cardLkr: number;
    bankTransferLkr: number;
    creditLkr: number;
  };
  invoiceCount: number;
  voidedCount: number;
  voidedTotalLkr: number;
  topSellingItems: Array<{
    sku: string;
    partName: string;
    qty: number;
    totalLkr: number;
  }>;
}

export interface SupplierRecord {
  id: string;
  shopId: string;
  name: string;
  contactPerson?: string;
  phone?: string;
  email?: string;
  address?: string;
  createdAt: string;
}

export interface ShopDashboardSummary {
  shop: ShopProfile;
  todayWalkInSalesLkr: number;
  todayWalkInInvoicesCount: number;
  totalStockUnits: number;
  totalReservedOnlineUnits: number;
  lowStockCount: number;
  outOfStockCount: number;
  scheduledArrivalsCount: number;
  pendingOnlineSubOrdersCount: number;
  flaggedPriceUpdatesCount: number;
  lowStockItems: ShopStockItem[];
  upcomingArrivals: StockArrivalBatch[];
  recentInvoices: PosInvoice[];
  urgentOnlineOrders: ShopOnlineSubOrder[];
}
