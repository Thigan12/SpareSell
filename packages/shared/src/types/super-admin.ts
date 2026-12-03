import type { FitmentRule, PartDetails } from '../validators/catalog-fitment';
import type { PartCategoryName, PartCondition, PaymentMethod } from './marketplace';

// ---------------------------------------------------------------------------
// 1. Super Admin Roles, Users & Session
// ---------------------------------------------------------------------------

export type SuperAdminRole =
  | 'SUPER_ADMIN'
  | 'CATALOG_CURATOR'
  | 'FINANCE_AUDITOR'
  | 'WAREHOUSE_DISPATCHER';

export interface SuperAdminUser {
  id: string;
  name: string;
  email: string;
  role: SuperAdminRole;
  avatarUrl?: string;
  status: 'ACTIVE' | 'SUSPENDED';
  lastLoginAt?: string;
  createdAt: string;
}

export interface SuperAdminSessionUser {
  userId: string;
  name: string;
  email: string;
  role: SuperAdminRole;
}

export interface SuperAdminSessionPayload extends SuperAdminSessionUser {
  exp: number;
  iat: number;
}

// ---------------------------------------------------------------------------
// 2. Master Catalog Products & Curated Pricing
// ---------------------------------------------------------------------------

export type DiscountType = 'PERCENTAGE' | 'FIXED_LKR' | 'NONE';

export interface SecondaryShopOffer {
  shopId: string;
  shopName: string;
  city: string;
  shopBasePriceLkr: number;
  stockQty: number;
  condition: PartCondition;
}

export interface MasterCatalogProduct {
  fitmentRules?: FitmentRule[];
  partDetails?: PartDetails;
  id: string;
  sku: string;
  mpn: string;
  name: string;
  brand: string;
  category: PartCategoryName;
  condition: PartCondition;
  shortDescription: string;
  specifications: Array<{ label: string; value: string }>;
  compatibleVehicles: string[];
  compatibleEngines: string[];
  fitmentNote: string;
  imageWebp: string;
  galleryImages: string[];
  /** Sovereign website selling price controlled strictly by Super Admin */
  salePriceLkr: number;
  /** Optional regular strike-through price before discount */
  regularPriceLkr?: number;
  discountType: DiscountType;
  discountValue: number;
  discountBadge?: string;
  isPublished: boolean;
  primaryShopId: string;
  primaryShopName: string;
  primaryCity: string;
  primaryShopBasePriceLkr: number;
  primaryStockQty: number;
  secondaryOffers: SecondaryShopOffer[];
  createdAt: string;
  updatedAt: string;
}

export type MarginStatus = 'HEALTHY' | 'WARNING' | 'CRITICAL_LOSS';

export type MarginAlertTrigger =
  | 'ARRIVAL_PRICE_HIKE'
  | 'BASE_PRICE_CHANGE'
  | 'DISCOUNT_BREACH'
  | 'MANUAL_AUDIT';

export interface MarginAlert {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  shopId: string;
  shopName: string;
  websiteSalePriceLkr: number;
  shopBasePriceLkr: number;
  grossMarginLkr: number;
  marginPercent: number;
  status: MarginStatus;
  triggeredBy: MarginAlertTrigger;
  isAcknowledged: boolean;
  notes?: string;
  createdAt: string;
  resolvedAt?: string;
  resolvedBy?: string;
}

// ---------------------------------------------------------------------------
// 3. Bank Slip Verification & Duplicate Reference Index
// ---------------------------------------------------------------------------

export type BankSlipVerificationStatus =
  | 'PENDING_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'SUSPECTED_FRAUD';

export type BankSlipRejectionReason =
  | 'UNREADABLE_OR_BLURRY_SLIP'
  | 'AMOUNT_MISMATCH'
  | 'DUPLICATE_REFERENCE_NUMBER'
  | 'FUNDS_NOT_RECEIVED_IN_ACCOUNT'
  | 'INCORRECT_ACCOUNT_OR_BENEFICIARY'
  | 'CUSTOMER_REQUESTED_CANCELLATION'
  | 'OTHER';

export interface BankSlipRecord {
  id: string;
  orderId: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  depositBankName: string;
  depositAmountLkr: number;
  expectedOrderTotalLkr: number;
  bankReference: string;
  slipFileUrl: string;
  slipFileName: string;
  fileMimeType: string;
  fileSizeBytes: number;
  verificationStatus: BankSlipVerificationStatus;
  isDuplicateReference: boolean;
  matchedOrderNumbers?: string[];
  rejectionReason?: BankSlipRejectionReason;
  rejectionNotes?: string;
  verifiedBy?: string;
  verifiedByName?: string;
  verifiedAt?: string;
  uploadedAt: string;
}

export interface DuplicateReferenceIndexEntry {
  referenceNumber: string;
  firstSeenOrderNumber: string;
  firstSeenOrderId: string;
  firstSeenTimestamp: string;
  timesEncountered: number;
  associatedOrderNumbers: string[];
}

// ---------------------------------------------------------------------------
// 4. Multi-Merchant Master Orders & Sub-Orders
// ---------------------------------------------------------------------------

export type MasterPaymentStatus =
  | 'AWAITING_SLIP_VERIFICATION'
  | 'SLIP_APPROVED'
  | 'SLIP_REJECTED'
  | 'COD_PENDING_CONFIRMATION'
  | 'COD_CONFIRMED'
  | 'PAID_ONLINE'
  | 'CANCELLED';

export type MerchantFulfillmentType = 'PARTNER_SHOP' | 'CENTRAL_WAREHOUSE';

export type AdminSubOrderStatus =
  | 'PENDING_APPROVAL'
  | 'ROUTED_TO_SHOP'
  | 'PACKING'
  | 'READY_FOR_COURIER'
  | 'CROSS_DOCK_TRANSIT'
  | 'AT_CENTRAL_HUB'
  | 'DISPATCHED'
  | 'DELIVERED'
  | 'CANCELLED';

export interface AdminSubOrderItem {
  productId: string;
  sku: string;
  name: string;
  brand: string;
  qty: number;
  customerUnitPriceLkr: number;
  customerLineTotalLkr: number;
  shopBaseUnitCostLkr: number;
  lineBasePayoutLkr: number;
  linePlatformGrossMarginLkr: number;
  warehouseBinLocation?: string;
}

export interface AdminSubOrder {
  id: string;
  subOrderNumber: string;
  masterOrderId: string;
  fulfillmentType: MerchantFulfillmentType;
  shopId?: string;
  shopName: string;
  shopCity?: string;
  items: AdminSubOrderItem[];
  customerSubtotalLkr: number;
  basePayoutTotalLkr: number;
  platformGrossMarginLkr: number;
  status: AdminSubOrderStatus;
  courierPartner?: string;
  waybillCode?: string;
  assignedAt: string;
  updatedAt: string;
}

export interface MasterCustomerOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  deliveryAddress: string;
  deliveryDistrict: string;
  deliveryPostalCode?: string;
  deliveryNotes?: string;
  paymentMethod: PaymentMethod;
  paymentStatus: MasterPaymentStatus;
  subtotalLkr: number;
  deliveryFeeLkr: number;
  totalLkr: number;
  bankSlipRecordId?: string;
  subOrders: AdminSubOrder[];
  isCrossDockConsolidation: boolean;
  createdAt: string;
  updatedAt: string;
}

// ---------------------------------------------------------------------------
// 5. Warehouse Central Inventory & Dispatch Management
// ---------------------------------------------------------------------------

export interface WarehouseBinLocation {
  zone: string; // e.g. "A", "B", "C", "D"
  aisle: string; // e.g. "01" - "20"
  rack: string; // e.g. "01" - "10"
  shelf: string; // e.g. "A" - "E"
  bin: string; // e.g. "01" - "20"
  fullCode: string; // e.g. "WH-A-03-B2"
}

export interface CentralWarehouseStockItem {
  id: string;
  sku: string;
  barcode: string;
  name: string;
  brand: string;
  category: PartCategoryName;
  binLocation: string;
  onHandQty: number;
  reservedQty: number;
  availableQty: number;
  lowStockThreshold: number;
  unitCostLkr: number;
  lastRestockDate: string;
  updatedAt: string;
}

export interface WarehouseDispatchBatch {
  id: string;
  batchCode: string;
  courierPartner: string;
  subOrderIds: string[];
  totalParcelsCount: number;
  status: 'PREPARING' | 'DISPATCHED_TO_COURIER';
  manifestPdfUrl?: string;
  dispatchedAt?: string;
  dispatchedBy?: string;
  createdAt: string;
}

// ---------------------------------------------------------------------------
// 6. Super Admin Audit Logging Service
// ---------------------------------------------------------------------------

export type SuperAdminAuditAction =
  | 'AUTH_LOGIN'
  | 'AUTH_LOGOUT'
  | 'AUTH_LOCKOUT'
  | 'CATALOG_PRODUCT_CREATE'
  | 'CATALOG_PRODUCT_UPDATE'
  | 'CATALOG_PRICE_CHANGE'
  | 'CATALOG_DISCOUNT_CHANGE'
  | 'CATALOG_PUBLISH_TOGGLE'
  | 'MARGIN_ALERT_RESOLVE'
  | 'BANK_SLIP_APPROVE'
  | 'BANK_SLIP_REJECT'
  | 'COD_ORDER_CONFIRM'
  | 'ORDER_MANUAL_SPLIT'
  | 'SUB_ORDER_STATUS_UPDATE'
  | 'SUB_ORDER_WAYBILL_ASSIGN'
  | 'WAREHOUSE_STOCK_ADJUST'
  | 'WAREHOUSE_BIN_REASSIGN'
  | 'DISPATCH_MANIFEST_CREATE'
  | 'SYSTEM_SETTINGS_UPDATE';

export type SuperAdminEntityType =
  | 'USER'
  | 'CATALOG'
  | 'MARGIN_ALERT'
  | 'PAYMENT'
  | 'ORDER'
  | 'SUB_ORDER'
  | 'WAREHOUSE'
  | 'SETTINGS';

export interface AuditFieldDiff {
  before?: unknown;
  after?: unknown;
}

export interface SuperAdminAuditLog {
  id: string;
  timestamp: string;
  actorId: string;
  actorName: string;
  actorRole: SuperAdminRole;
  action: SuperAdminAuditAction;
  entityType: SuperAdminEntityType;
  entityId: string;
  summary: string;
  ipAddress?: string;
  diff?: Record<string, AuditFieldDiff>;
}
