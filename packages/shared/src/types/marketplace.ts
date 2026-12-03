import type { PublicFitmentRule, PartDetails } from '../validators/catalog-fitment';
export type PartCategoryName =
  | 'Engine Parts'
  | 'Brake Parts'
  | 'Filters'
  | 'Battery'
  | 'Suspension'
  | 'Lighting'
  | 'Tyres & Rims'
  | 'Accessories';

export type PartCondition = 'NEW_OEM' | 'NEW_AFTERMARKET' | 'RECONDITIONED';

export type StockAvailability = 'IN_STOCK' | 'LOW_STOCK' | 'ARRIVING_SOON';

export type FulfillmentChannel =
  | 'DIRECT_MERCHANT'
  | 'SPARESELL_WAREHOUSE'
  | 'SPARESELL_COURIER';

export interface MerchantOffer {
  offerId: string;
  shopSku?: string;
  shopId: string;
  shopName: string;
  city: string;
  /** Curated website selling price controlled by SpareSell Super Admin (LKR). */
  salePriceLkr: number;
  stockQty: number;
  condition: PartCondition;
  expectedArrivalDate?: string;
  fulfillmentChannel: FulfillmentChannel;
}

export interface ProductSpecification {
  label: string;
  value: string;
}

export interface MarketplaceProduct {
  fitmentRules?: PublicFitmentRule[];
  partDetails?: PartDetails;
  id: string;
  slug: string;
  name: string;
  mpn: string;
  sku: string;
  category: PartCategoryName;
  brand: string;
  condition: PartCondition;
  /** Curated website sale price controlled exclusively by SpareSell Super Admin. */
  salePriceLkr: number;
  /** Optional regular price before Super Admin discount (LKR). */
  regularPriceLkr?: number;
  discountBadge?: string;
  primaryShopId: string;
  primaryShopName: string;
  primaryCity: string;
  /** Real-time synced stock from Shop POS or SpareSell Warehouse. */
  stockQty: number;
  availability: StockAvailability;
  /** Date current batch arrived at shop/warehouse (YYYY-MM-DD). */
  lastArrivalDate: string;
  /** Expected next restock arrival date when ARRIVING_SOON or scheduled (YYYY-MM-DD). */
  expectedArrivalDate?: string;
  showArrivalDate: boolean;
  verifiedFitment: boolean;
  compatibleVehicles: string[];
  compatibleEngines: string[];
  fitmentNote: string;
  shortDescription: string;
  specifications: ProductSpecification[];
  imageWebp: string;
  rating: number;
  reviewsCount: number;
  otherOffers: MerchantOffer[];
}

export interface VehicleConfig {
  make: string;
  model: string;
  year: string;
  variant: string;
  engine: string;
}

export interface CategorySummary {
  name: PartCategoryName;
  slug: string;
  count: number;
  imageWebp: string;
  description: string;
  subcategories: string[];
}

export interface PartnerShop {
  id: string;
  slug: string;
  name: string;
  city: string;
  address: string;
  rating: string;
  reviewsCount: number;
  listingsCount: number;
  specialties: string[];
  badge: string;
  isCentralWarehouse?: boolean;
}

export interface GarageVehicle {
  id: string;
  regNo: string;
  make: string;
  model: string;
  year: string;
  chassis: string;
  odometer: string;
  dueAlert: string;
}

export type PaymentMethod = 'BANK_SLIP' | 'COD';

export type OrderPaymentStatus =
  | 'AWAITING_SLIP_VERIFICATION'
  | 'PAYMENT_CONFIRMED'
  | 'COD_PENDING_CONFIRMATION'
  | 'COD_SETTLED'
  | 'COD_CONFIRMED'
  | 'SLIP_REJECTED'
  | 'CANCELLED';

export type SubOrderFulfillmentStatus =
  | 'PROCESSING'
  | 'PACKED'
  | 'IN_TRANSIT'
  | 'DELIVERED'
  | 'CANCELLED';

export interface SavedAddress {
  id: string;
  label: string;
  recipientName: string;
  phone: string;
  district: string;
  address: string;
  postalCode?: string;
  isDefault: boolean;
}

export interface MerchantSubOrder {
  merchantOrderId: string;
  shopName: string;
  fulfillmentLabel: string;
  status: SubOrderFulfillmentStatus;
  nextStep?: string;
  courierPartner?: string;
  waybillCode?: string;
  itemsSummary: string;
  items?: Array<{ id: string; name: string; sku: string; quantity: number }>;
}

export interface CustomerOrder {
  trackingKey?: string;
  orderNumber: string;
  date: string;
  paymentMethod: PaymentMethod;
  paymentStatus: OrderPaymentStatus;
  bankReference?: string;
  slipFileName?: string;
  rejectionReason?: string;
  rejectionNotes?: string;
  expiresAt?: string;
  cancelledReason?: string;
  deliveryDistrict: string;
  subtotalLkr?: number;
  deliveryFeeLkr?: number;
  estimatedDeliveryLabel?: string;
  totalLkr: number;
  subOrders: MerchantSubOrder[];
}

export interface CartItem {
  productName?: string;
  fitmentRules?: PublicFitmentRule[];
  productId: string;
  offerId: string;
  shopName: string;
  unitPriceLkr: number;
  qty: number;
}
