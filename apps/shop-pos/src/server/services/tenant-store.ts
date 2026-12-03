import { AsyncLocalStorage } from 'node:async_hooks';
import { randomUUID } from 'node:crypto';
import type {
  AuditLogAction,
  AuditLogEntry,
  CustomerPurchaseRecord,
  DailyZReport,
  OnlineSubOrderStatus,
  ParkedPosBill,
  PosInvoice,
  PosInvoiceLine,
  PosReturn,
  ShopCustomer,
  ShopDashboardSummary,
  ShopOnlineSubOrder,
  ShopProfile,
  ShopRole,
  ShopStockItem,
  StockAdjustmentReason,
  StockAdjustmentRecord,
  StockArrivalBatch,
  StockSyncStatus,
  SupplierRecord,
} from '@sparesell/shared';
import { isValidSlPhone } from '@sparesell/shared';
import { verifyOwnerPin } from '../auth/session';

interface CreateStockInput {
  manufacturerPartNumber?: string;
  sku: string;
  barcode: string;
  name: string;
  brand: string;
  category: ShopStockItem['category'];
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

interface UpdateStockInput {
  barcode?: string;
  expectedStockQty?: number;
  rackLocation?: string;
  vehicleFitmentSummary?: string;
  stockQty?: number;
  lowStockThreshold?: number;
  shopBasePriceLkr?: number;
  counterRetailPriceLkr?: number;
  lastArrivalDate?: string;
  expectedArrivalDate?: string;
  incomingQty?: number;
  allowBelowBase?: boolean;
}

interface StockAdjustmentInput {
  deltaQty: number;
  reason: StockAdjustmentReason;
  notes?: string;
}

interface CreateArrivalInput {
  stockItemId: string;
  supplierName: string;
  qty: number;
  unitBasePriceLkr: number;
  arrivalDate: string;
  status: 'SCHEDULED' | 'ARRIVED';
  notes?: string;
  confirmPriceDiscrepancy?: boolean;
}

interface CheckoutInput {
  customerName: string;
  customerPhone?: string;
  vehicleReg?: string;
  paymentMode: PosInvoice['paymentMode'];
  discountLkr: number;
  amountTenderedLkr?: number;
  printFormat?: PosInvoice['printFormat'];
  lines: Array<{ stockItemId: string; qty: number; discountLkr?: number }>;
  ownerPin?: string;
}

interface UpdateSettingsInput {
  phone?: string;
  address?: string;
  city?: string;
  defaultPrintFormat?: ShopProfile['defaultPrintFormat'];
  onlineSafetyBufferQty?: number;
}

export type StoreMutationResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; error: string };

export interface TenantDatabase {
  linkedOfferIds?: string[];
  checkoutAttempts?: Record<string, { fingerprint: string; invoiceId: string }>;
  shops: Record<string, ShopProfile>;
  stockItems: ShopStockItem[];
  arrivalBatches: StockArrivalBatch[];
  invoices: PosInvoice[];
  onlineOrders: ShopOnlineSubOrder[];
  auditLogs: AuditLogEntry[];
  stockAdjustments: StockAdjustmentRecord[];
  customers: ShopCustomer[];
  parkedBills: ParkedPosBill[];
  suppliers: SupplierRecord[];
  invoiceSeqByShop: Record<string, number>;
  batchSeqByShop: Record<string, number>;
}

declare global {
  var __SPARESELL_SHOP_POS_STORE__: TenantDatabase | undefined;
}

export function getColomboDate(date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Colombo' }).format(date);
}

export function getColomboTimestamp(): string {
  return new Date().toISOString();
}

function isoDateDaysOffset(days: number): string {
  const colomboToday = getColomboDate();
  const parts = colomboToday.split('-').map(Number);
  const y = parts[0] ?? 2026;
  const m = parts[1] ?? 1;
  const d = parts[2] ?? 1;
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return date.toISOString().slice(0, 10);
}

export function computeSyncStatus(item: {
  stockQty: number;
  lowStockThreshold: number;
  incomingQty: number;
}): StockSyncStatus {
  if (item.stockQty <= 0 && item.incomingQty > 0) {
    return 'INCOMING_ONLY';
  }
  if (item.stockQty <= 0) {
    return 'OUT_OF_STOCK';
  }
  if (item.stockQty <= item.lowStockThreshold) {
    return 'LOW_STOCK';
  }
  return 'SYNCED';
}

function createSeedDatabase(): TenantDatabase {
  const today = isoDateDaysOffset(0);
  const yesterday = isoDateDaysOffset(-1);
  const threeDaysAgo = isoDateDaysOffset(-3);
  const twoDaysLater = isoDateDaysOffset(2);
  const fiveDaysLater = isoDateDaysOffset(5);

  return {
    shops: {
      'SHP-01': {
        id: 'SHP-01',
        code: 'CMB-01',
        name: 'Colombo Genuine Motors',
        ownerName: 'Kasun Perera',
        phone: '+94 11 268 4410',
        address: '142 Panchikawatta Road, Colombo 10',
        city: 'Colombo',
        brNumber: 'PV-00291482',
        vatNumber: '114829104-7000',
        defaultPrintFormat: 'THERMAL_80MM',
        onlineSafetyBufferQty: 2,
        status: 'ACTIVE',
      },
      'SHP-02': {
        id: 'SHP-02',
        code: 'JAF-02',
        name: 'Jaffna Auto Spares',
        ownerName: 'Suresh Kumar',
        phone: '+94 21 222 5900',
        address: '88 Hospital Road, Jaffna',
        city: 'Jaffna',
        brNumber: 'PV-00384110',
        defaultPrintFormat: 'A4_FORMAL',
        onlineSafetyBufferQty: 1,
        status: 'ACTIVE',
      },
    },
    stockItems: [
      {
        id: 'stk-cmb-01',
        shopId: 'SHP-01',
        sku: 'TOY-90915-YZZE1',
        barcode: '4901234560101',
        name: 'Toyota Genuine Oil Filter 90915-YZZE1',
        brand: 'Toyota Genuine',
        category: 'Filters',
        rackLocation: 'A1-04',
        vehicleFitmentSummary: 'Toyota Corolla / Aqua / Vitz / Axio',
        stockQty: 24,
        reservedOnlineQty: 2,
        lowStockThreshold: 8,
        shopBasePriceLkr: 2450,
        counterRetailPriceLkr: 2950,
        lastArrivalDate: threeDaysAgo,
        expectedArrivalDate: fiveDaysLater,
        incomingQty: 30,
        syncStatus: 'SYNCED',
        priceChangeFlaggedForAdmin: false,
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'stk-cmb-02',
        shopId: 'SHP-01',
        sku: 'AKB-AN707WK',
        barcode: '4901234560102',
        name: 'Akebono Ceramic Front Brake Pads (AN-707WK)',
        brand: 'Akebono',
        category: 'Brake Parts',
        rackLocation: 'B2-11',
        vehicleFitmentSummary: 'Toyota Prius / Corolla NZE141 / Allion',
        stockQty: 6,
        reservedOnlineQty: 1,
        lowStockThreshold: 6,
        shopBasePriceLkr: 13800,
        counterRetailPriceLkr: 15900,
        lastArrivalDate: yesterday,
        expectedArrivalDate: twoDaysLater,
        incomingQty: 15,
        syncStatus: 'LOW_STOCK',
        priceChangeFlaggedForAdmin: false,
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'stk-cmb-03',
        shopId: 'SHP-01',
        sku: 'AMA-PRO-55B24R',
        barcode: '4901234560103',
        name: 'Amaron Pro Hybrid 12V 45Ah Maintenance-Free Battery',
        brand: 'Amaron',
        category: 'Battery',
        rackLocation: 'D4-02',
        vehicleFitmentSummary: 'Honda Fit GP5 / Vezel / Toyota Aqua',
        stockQty: 11,
        reservedOnlineQty: 0,
        lowStockThreshold: 4,
        shopBasePriceLkr: 36500,
        counterRetailPriceLkr: 41500,
        lastArrivalDate: yesterday,
        incomingQty: 0,
        syncStatus: 'SYNCED',
        priceChangeFlaggedForAdmin: false,
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'stk-cmb-04',
        shopId: 'SHP-01',
        sku: 'KYB-339142',
        barcode: '4901234560104',
        name: 'KYB Excel-G Gas Front Shock Absorber (RH)',
        brand: 'KYB',
        category: 'Suspension',
        rackLocation: 'C1-08',
        vehicleFitmentSummary: 'Toyota Premio / Allion NZT260',
        stockQty: 4,
        reservedOnlineQty: 1,
        lowStockThreshold: 5,
        shopBasePriceLkr: 21500,
        counterRetailPriceLkr: 24900,
        lastArrivalDate: isoDateDaysOffset(-12),
        expectedArrivalDate: twoDaysLater,
        incomingQty: 12,
        syncStatus: 'LOW_STOCK',
        priceChangeFlaggedForAdmin: false,
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'stk-cmb-05',
        shopId: 'SHP-01',
        sku: 'BRG-ECP-195-65',
        barcode: '4901234560105',
        name: 'Bridgestone Ecopia EP300 195/65R15 Tyre',
        brand: 'Bridgestone',
        category: 'Tyres & Rims',
        rackLocation: 'T1-01',
        vehicleFitmentSummary: 'Toyota Prius / Axio / Honda Civic',
        stockQty: 0,
        reservedOnlineQty: 0,
        lowStockThreshold: 4,
        shopBasePriceLkr: 24200,
        counterRetailPriceLkr: 27500,
        lastArrivalDate: isoDateDaysOffset(-18),
        expectedArrivalDate: twoDaysLater,
        incomingQty: 16,
        syncStatus: 'INCOMING_ONLY',
        priceChangeFlaggedForAdmin: false,
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'stk-cmb-06',
        shopId: 'SHP-01',
        sku: 'EXD-TYK2156',
        barcode: '4901234560106',
        name: 'Exedy Clutch Plate & Pressure Cover Kit',
        brand: 'Exedy',
        category: 'Engine Parts',
        rackLocation: 'E3-07',
        vehicleFitmentSummary: 'Suzuki Alto / Wagon R K10',
        stockQty: 9,
        reservedOnlineQty: 0,
        lowStockThreshold: 3,
        shopBasePriceLkr: 28900,
        counterRetailPriceLkr: 33500,
        lastArrivalDate: threeDaysAgo,
        incomingQty: 0,
        syncStatus: 'SYNCED',
        priceChangeFlaggedForAdmin: false,
        updatedAt: new Date().toISOString(),
      },

      // Tenant SHP-02 (Jaffna Auto Spares) — completely isolated
      {
        id: 'stk-jaf-01',
        shopId: 'SHP-02',
        sku: 'DNS-IXUH22',
        barcode: '8809876540201',
        name: 'Denso Iridium Power Spark Plug Set (4pcs)',
        brand: 'Denso',
        category: 'Engine Parts',
        rackLocation: 'J-A2',
        vehicleFitmentSummary: 'Suzuki Wagon R / Honda Grace / Nissan Dayz',
        stockQty: 18,
        reservedOnlineQty: 2,
        lowStockThreshold: 5,
        shopBasePriceLkr: 11200,
        counterRetailPriceLkr: 13500,
        lastArrivalDate: yesterday,
        incomingQty: 0,
        syncStatus: 'SYNCED',
        priceChangeFlaggedForAdmin: false,
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'stk-jaf-02',
        shopId: 'SHP-02',
        sku: 'PHI-ULT-H4',
        barcode: '8809876540202',
        name: 'Philips Ultinon Pro6000 H4 LED Headlight Kit',
        brand: 'Philips',
        category: 'Lighting',
        rackLocation: 'J-B5',
        vehicleFitmentSummary: 'Toyota Hilux / Mitsubishi Montero / Suzuki Swift',
        stockQty: 3,
        reservedOnlineQty: 0,
        lowStockThreshold: 4,
        shopBasePriceLkr: 19400,
        counterRetailPriceLkr: 22800,
        lastArrivalDate: isoDateDaysOffset(-8),
        expectedArrivalDate: fiveDaysLater,
        incomingQty: 10,
        syncStatus: 'LOW_STOCK',
        priceChangeFlaggedForAdmin: false,
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'stk-jaf-03',
        shopId: 'SHP-02',
        sku: 'MCH-PRM4-205',
        barcode: '8809876540203',
        name: 'Michelin Primacy 4 205/55R16 Tubeless Tyre',
        brand: 'Michelin',
        category: 'Tyres & Rims',
        rackLocation: 'J-T1',
        vehicleFitmentSummary: 'Honda Civic FC / Mazda3 / Toyota Corolla Sport',
        stockQty: 8,
        reservedOnlineQty: 0,
        lowStockThreshold: 4,
        shopBasePriceLkr: 39500,
        counterRetailPriceLkr: 44500,
        lastArrivalDate: threeDaysAgo,
        incomingQty: 0,
        syncStatus: 'SYNCED',
        priceChangeFlaggedForAdmin: false,
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'stk-jaf-04',
        shopId: 'SHP-02',
        sku: 'VCT-AIR-SZ01',
        barcode: '8809876540204',
        name: 'Vic OEM Engine Air Filter A-978',
        brand: 'Vic Japan',
        category: 'Filters',
        rackLocation: 'J-A6',
        vehicleFitmentSummary: 'Suzuki Alto 800 / Spacia / Every',
        stockQty: 14,
        reservedOnlineQty: 0,
        lowStockThreshold: 5,
        shopBasePriceLkr: 2900,
        counterRetailPriceLkr: 3600,
        lastArrivalDate: today,
        incomingQty: 0,
        syncStatus: 'SYNCED',
        priceChangeFlaggedForAdmin: false,
        updatedAt: new Date().toISOString(),
      },
    ],
    arrivalBatches: [
      {
        id: 'arr-cmb-01',
        batchCode: 'GRN-CMB-2026-041',
        shopId: 'SHP-01',
        stockItemId: 'stk-cmb-05',
        sku: 'BRG-ECP-195-65',
        partName: 'Bridgestone Ecopia EP300 195/65R15 Tyre',
        supplierName: 'TireHouse Lanka (Pvt) Ltd',
        qty: 16,
        unitBasePriceLkr: 24200,
        arrivalDate: twoDaysLater,
        status: 'SCHEDULED',
        notes: 'Awaiting container clearance from Colombo Port',
        createdBy: 'Kasun Perera',
        createdAt: yesterday,
      },
      {
        id: 'arr-cmb-02',
        batchCode: 'GRN-CMB-2026-042',
        shopId: 'SHP-01',
        stockItemId: 'stk-cmb-02',
        sku: 'AKB-AN707WK',
        partName: 'Akebono Ceramic Front Brake Pads (AN-707WK)',
        supplierName: 'Nippon Direct Imports',
        qty: 15,
        unitBasePriceLkr: 13800,
        arrivalDate: twoDaysLater,
        status: 'SCHEDULED',
        notes: 'Weekly Panchikawatta replenishment',
        createdBy: 'Kasun Perera',
        createdAt: today,
      },
      {
        id: 'arr-cmb-03',
        batchCode: 'GRN-CMB-2026-043',
        shopId: 'SHP-01',
        stockItemId: 'stk-cmb-04',
        sku: 'KYB-339142',
        partName: 'KYB Excel-G Gas Front Shock Absorber (RH)',
        supplierName: 'Nippon Direct Imports',
        qty: 12,
        unitBasePriceLkr: 21500,
        arrivalDate: twoDaysLater,
        status: 'SCHEDULED',
        createdBy: 'Kasun Perera',
        createdAt: today,
      },
      {
        id: 'arr-cmb-04',
        batchCode: 'GRN-CMB-2026-039',
        shopId: 'SHP-01',
        stockItemId: 'stk-cmb-01',
        sku: 'TOY-90915-YZZE1',
        partName: 'Toyota Genuine Oil Filter 90915-YZZE1',
        supplierName: 'Lanka Auto Distributors',
        qty: 30,
        unitBasePriceLkr: 2450,
        arrivalDate: threeDaysAgo,
        status: 'ARRIVED',
        createdBy: 'Kasun Perera',
        createdAt: threeDaysAgo,
        receivedAt: threeDaysAgo,
      },
      {
        id: 'arr-jaf-01',
        batchCode: 'GRN-JAF-2026-019',
        shopId: 'SHP-02',
        stockItemId: 'stk-jaf-02',
        sku: 'PHI-ULT-H4',
        partName: 'Philips Ultinon Pro6000 H4 LED Headlight Kit',
        supplierName: 'North Lanka Auto Trade',
        qty: 10,
        unitBasePriceLkr: 19400,
        arrivalDate: fiveDaysLater,
        status: 'SCHEDULED',
        notes: 'Dispatched via A9 Express Logistics',
        createdBy: 'Suresh Kumar',
        createdAt: today,
      },
      {
        id: 'arr-jaf-02',
        batchCode: 'GRN-JAF-2026-018',
        shopId: 'SHP-02',
        stockItemId: 'stk-jaf-04',
        sku: 'VCT-AIR-SZ01',
        partName: 'Vic OEM Engine Air Filter A-978',
        supplierName: 'Colombo Auto Wholesale',
        qty: 15,
        unitBasePriceLkr: 2900,
        arrivalDate: today,
        status: 'ARRIVED',
        createdBy: 'Suresh Kumar',
        createdAt: today,
        receivedAt: today,
      },
    ],
    invoices: [
      {
        id: 'inv-cmb-1001',
        invoiceNumber: 'INV-SHP-01-2026-1001',
        shopId: 'SHP-01',
        shopName: 'Colombo Genuine Motors',
        shopAddress: '142 Panchikawatta Road, Colombo 10',
        shopPhone: '+94 11 268 4410',
        shopBrNumber: 'PV-00291482',
        cashierName: 'Nimali Silva',
        customerName: 'Rohan Wijesinghe',
        customerPhone: '077 412 8890',
        vehicleReg: 'WP CAK-4821',
        paymentMode: 'CASH',
        lines: [
          {
            stockItemId: 'stk-cmb-02',
            sku: 'AKB-AN707WK',
            partName: 'Akebono Ceramic Front Brake Pads (AN-707WK)',
            qty: 1,
            unitPriceLkr: 15900,
            lineTotalLkr: 15900,
          },
          {
            stockItemId: 'stk-cmb-01',
            sku: 'TOY-90915-YZZE1',
            partName: 'Toyota Genuine Oil Filter 90915-YZZE1',
            qty: 2,
            unitPriceLkr: 2950,
            lineTotalLkr: 5900,
          },
        ],
        subtotalLkr: 21800,
        discountLkr: 300,
        grandTotalLkr: 21500,
        amountTenderedLkr: 22000,
        changeDueLkr: 500,
        printFormat: 'THERMAL_80MM',
        createdAt: `${today}T09:35:00.000Z`,
      },
      {
        id: 'inv-cmb-1002',
        invoiceNumber: 'INV-SHP-01-2026-1002',
        shopId: 'SHP-01',
        shopName: 'Colombo Genuine Motors',
        shopAddress: '142 Panchikawatta Road, Colombo 10',
        shopPhone: '+94 11 268 4410',
        shopBrNumber: 'PV-00291482',
        cashierName: 'Kasun Perera',
        customerName: 'Dilantha Garage Services',
        customerPhone: '071 998 3311',
        vehicleReg: 'WP CBA-9104',
        paymentMode: 'CARD',
        lines: [
          {
            stockItemId: 'stk-cmb-03',
            sku: 'AMA-PRO-55B24R',
            partName: 'Amaron Pro Hybrid 12V 45Ah Maintenance-Free Battery',
            qty: 1,
            unitPriceLkr: 41500,
            lineTotalLkr: 41500,
          },
        ],
        subtotalLkr: 41500,
        discountLkr: 0,
        grandTotalLkr: 41500,
        printFormat: 'A4_FORMAL',
        createdAt: `${today}T11:12:00.000Z`,
      },
      {
        id: 'inv-jaf-2001',
        invoiceNumber: 'INV-SHP-02-2026-2001',
        shopId: 'SHP-02',
        shopName: 'Jaffna Auto Spares',
        shopAddress: '88 Hospital Road, Jaffna',
        shopPhone: '+94 21 222 5900',
        shopBrNumber: 'PV-00384110',
        cashierName: 'Suresh Kumar',
        customerName: 'Pradeepan Motors',
        customerPhone: '077 204 7122',
        vehicleReg: 'NP BGA-3109',
        paymentMode: 'CASH',
        lines: [
          {
            stockItemId: 'stk-jaf-03',
            sku: 'MCH-PRM4-205',
            partName: 'Michelin Primacy 4 205/55R16 Tubeless Tyre',
            qty: 2,
            unitPriceLkr: 44500,
            lineTotalLkr: 89000,
          },
        ],
        subtotalLkr: 89000,
        discountLkr: 1000,
        grandTotalLkr: 88000,
        amountTenderedLkr: 90000,
        changeDueLkr: 2000,
        printFormat: 'A4_FORMAL',
        createdAt: `${today}T10:15:00.000Z`,
      },
    ],
    onlineOrders: [
      {
        id: 'sub-cmb-501',
        subOrderNumber: 'SUB-SS-8841-A',
        parentOrderNumber: 'SS-2026-8841',
        shopId: 'SHP-01',
        customerCity: 'Maharagama, Colombo',
        courierPartner: 'SpareSell Express Rider',
        paymentBadge: 'ADMIN_VERIFIED_SLIP',
        status: 'NEW_ORDER',
        lines: [
          {
            stockItemId: 'stk-cmb-01',
            sku: 'TOY-90915-YZZE1',
            partName: 'Toyota Genuine Oil Filter 90915-YZZE1',
            rackLocation: 'A1-04',
            qty: 2,
            shopBaseUnitLkr: 2450,
            lineBasePayoutLkr: 4900,
          },
          {
            stockItemId: 'stk-cmb-02',
            sku: 'AKB-AN707WK',
            partName: 'Akebono Ceramic Front Brake Pads (AN-707WK)',
            rackLocation: 'B2-11',
            qty: 1,
            shopBaseUnitLkr: 13800,
            lineBasePayoutLkr: 13800,
          },
        ],
        shopBasePayoutLkr: 18700,
        assignedAt: `${today}T08:40:00.000Z`,
        updatedAt: `${today}T08:40:00.000Z`,
        dispatchDeadline: `${today} 16:30`,
      },
      {
        id: 'sub-cmb-502',
        subOrderNumber: 'SUB-SS-8837-B',
        parentOrderNumber: 'SS-2026-8837',
        shopId: 'SHP-01',
        customerCity: 'Kandy',
        courierPartner: 'Pronto Lanka Courier',
        waybillCode: 'PRN-CMB-77219',
        paymentBadge: 'COD_APPROVED',
        status: 'PACKING',
        lines: [
          {
            stockItemId: 'stk-cmb-04',
            sku: 'KYB-339142',
            partName: 'KYB Excel-G Gas Front Shock Absorber (RH)',
            rackLocation: 'C1-08',
            qty: 1,
            shopBaseUnitLkr: 21500,
            lineBasePayoutLkr: 21500,
          },
        ],
        shopBasePayoutLkr: 21500,
        assignedAt: `${yesterday}T15:20:00.000Z`,
        updatedAt: `${today}T09:10:00.000Z`,
        dispatchDeadline: `${today} 15:00`,
      },
      {
        id: 'sub-jaf-701',
        subOrderNumber: 'SUB-SS-8845-A',
        parentOrderNumber: 'SS-2026-8845',
        shopId: 'SHP-02',
        customerCity: 'Kilinochchi',
        courierPartner: 'SpareSell North Hub',
        paymentBadge: 'ADMIN_VERIFIED_SLIP',
        status: 'NEW_ORDER',
        lines: [
          {
            stockItemId: 'stk-jaf-01',
            sku: 'DNS-IXUH22',
            partName: 'Denso Iridium Power Spark Plug Set (4pcs)',
            rackLocation: 'J-A2',
            qty: 2,
            shopBaseUnitLkr: 11200,
            lineBasePayoutLkr: 22400,
          },
        ],
        shopBasePayoutLkr: 22400,
        assignedAt: `${today}T09:05:00.000Z`,
        updatedAt: `${today}T09:05:00.000Z`,
        dispatchDeadline: `${today} 17:00`,
      },
    ],
    invoiceSeqByShop: {
      'SHP-01': 1003,
      'SHP-02': 2002,
    },
    batchSeqByShop: {
      'SHP-01': 44,
      'SHP-02': 20,
    },
    auditLogs: [],
    stockAdjustments: [],
    customers: [
      {
        id: 'cus-cmb-01',
        shopId: 'SHP-01',
        name: 'Dilantha Garage Services',
        phone: '0719983311',
        vehicleRegs: ['WP CBA-9104', 'WP CAD-4022'],
        email: 'dilantha.garage@gmail.com',
        address: '88 Baseline Road, Dematagoda',
        notes: 'Priority fleet customer. Prefers genuine Amaron batteries and Toyota OEM filters.',
        outstandingCreditLkr: 0,
        totalSpendLkr: 41500,
        visitCount: 1,
        lastVisitDate: today,
        createdAt: threeDaysAgo,
        updatedAt: today,
      },
      {
        id: 'cus-cmb-02',
        shopId: 'SHP-01',
        name: 'Sampath Auto Clinic',
        phone: '0773344556',
        vehicleRegs: ['WP CAK-4821', 'CAA-1234'],
        email: 'info@sampathautoclinic.lk',
        address: '22 Old Moor Street, Colombo 12',
        notes: 'Weekly brake pad and filter bulk purchaser.',
        outstandingCreditLkr: 18500,
        totalSpendLkr: 125000,
        visitCount: 4,
        lastVisitDate: yesterday,
        createdAt: threeDaysAgo,
        updatedAt: yesterday,
      },
      {
        id: 'cus-jaf-01',
        shopId: 'SHP-02',
        name: 'Pradeepan Motors',
        phone: '0772047122',
        vehicleRegs: ['NP BGA-3109'],
        email: 'pradeepan.motors@yahoo.com',
        address: '14 KKS Road, Jaffna',
        notes: 'Commercial taxi fleet maintenance.',
        outstandingCreditLkr: 15000,
        totalSpendLkr: 88000,
        visitCount: 1,
        lastVisitDate: today,
        createdAt: threeDaysAgo,
        updatedAt: today,
      },
    ],
    parkedBills: [
      {
        id: 'park-cmb-01',
        shopId: 'SHP-01',
        label: 'Waiting for mechanic confirmation',
        customerName: 'Sampath Auto Clinic',
        customerPhone: '0773344556',
        vehicleReg: 'WP CAK-4821',
        paymentMode: 'CASH',
        discountLkr: 0,
        lines: [
          {
            stockItemId: 'stk-cmb-02',
            qty: 2,
            unitPriceLkr: 12800,
            discountLkr: 0,
          },
        ],
        parkedAt: `${today}T08:30:00.000Z`,
        parkedBy: 'Kasun Perera',
      },
    ],
    suppliers: [
      {
        id: 'sup-01',
        shopId: 'SHP-01',
        name: 'Lanka Auto Distributors',
        contactPerson: 'Rohan Silva',
        phone: '0112684410',
        email: 'orders@lankaautodist.lk',
        address: '142 Panchikawatta Rd, Colombo 10',
        createdAt: threeDaysAgo,
      },
      {
        id: 'sup-02',
        shopId: 'SHP-01',
        name: 'Colombo Auto Wholesale',
        contactPerson: 'Mohamed Rizvi',
        phone: '0112445566',
        email: 'sales@colomboautowholesale.lk',
        address: '88 Sri Sangaraja Mawatha, Colombo 10',
        createdAt: threeDaysAgo,
      },
      {
        id: 'sup-03',
        shopId: 'SHP-02',
        name: 'North Lanka Auto Trade',
        contactPerson: 'K. Selvaraj',
        phone: '0212225900',
        email: 'contact@northlankaauto.lk',
        address: '55 Hospital Road, Jaffna',
        createdAt: threeDaysAgo,
      },
    ],
  };
}

export const tenantContext = new AsyncLocalStorage<TenantDatabase>();

export function createTenantDatabase(profile: ShopProfile): TenantDatabase {
  return {
    shops: { [profile.id]: profile },
    stockItems: [], arrivalBatches: [], invoices: [], onlineOrders: [],
    auditLogs: [], stockAdjustments: [], customers: [], parkedBills: [], suppliers: [],
    invoiceSeqByShop: {}, batchSeqByShop: {}, checkoutAttempts: {},
  };
}

function getDb(): TenantDatabase {
  const scoped = tenantContext.getStore();
  if (scoped) return scoped;
  if (!globalThis.__SPARESELL_SHOP_POS_STORE__) {
    globalThis.__SPARESELL_SHOP_POS_STORE__ = createSeedDatabase();
  }
  return globalThis.__SPARESELL_SHOP_POS_STORE__;
}

function refreshStockExpectedArrival(db: TenantDatabase, stockItem: ShopStockItem) {
  const scheduled = db.arrivalBatches
    .filter(
      (b) =>
        b.shopId === stockItem.shopId &&
        b.stockItemId === stockItem.id &&
        b.status === 'SCHEDULED'
    )
    .sort((a, b) => a.arrivalDate.localeCompare(b.arrivalDate));

  stockItem.incomingQty = scheduled.reduce((sum, b) => sum + b.qty, 0);
  stockItem.expectedArrivalDate = scheduled[0]?.arrivalDate;
  stockItem.syncStatus = computeSyncStatus(stockItem);
}

export function recordAuditLog(
  entry: Omit<AuditLogEntry, 'id' | 'timestamp'>
): AuditLogEntry {
  const db = getDb();
  const fullLog: AuditLogEntry = {
    ...entry,
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
  };
  db.auditLogs.unshift(fullLog);
  return fullLog;
}

export function listAuditLogs(shopId: string): AuditLogEntry[] {
  return getDb()
    .auditLogs.filter((log) => log.shopId === shopId || log.shopId === 'SYSTEM')
    .map((log) => ({ ...log }));
}

export function getShopProfile(shopId: string): ShopProfile | null {
  const shop = getDb().shops[shopId];
  return shop ? { ...shop } : null;
}

export function updateShopSettings(
  shopId: string,
  input: UpdateSettingsInput,
  actorId = 'usr-owner',
  actorName = 'Shop Owner',
  actorRole: ShopRole = 'SHOP_OWNER'
): StoreMutationResult<ShopProfile> {
  const db = getDb();
  const shop = db.shops[shopId];
  if (!shop) {
    return { ok: false, status: 404, error: 'Partner shop not found' };
  }
  if (input.phone !== undefined) shop.phone = input.phone;
  if (input.address !== undefined) shop.address = input.address;
  if (input.city !== undefined) shop.city = input.city;
  if (input.defaultPrintFormat !== undefined) {
    shop.defaultPrintFormat = input.defaultPrintFormat;
  }
  if (input.onlineSafetyBufferQty !== undefined) {
    shop.onlineSafetyBufferQty = input.onlineSafetyBufferQty;
  }

  recordAuditLog({
    shopId,
    actorId,
    actorName,
    actorRole,
    action: 'SETTINGS_UPDATE',
    entityType: 'SETTINGS',
    entityId: shop.id,
    summary: `Updated shop settings for ${shop.name}`,
    details: { ...input },
  });

  return { ok: true, data: { ...shop } };
}

export function listShopStock(
  shopId: string,
  actorRole?: ShopRole
): ShopStockItem[] {
  return getDb()
    .stockItems.filter((item) => item.shopId === shopId)
    .map((item) => {
      const copy = { ...item };
      if (actorRole === 'SHOP_CASHIER') {
        delete copy.shopBasePriceLkr;
        delete copy.priceChangeFlaggedForAdmin;
      }
      return copy;
    });
}

export function getShopStockItem(
  shopId: string,
  itemId: string,
  actorRole?: ShopRole
): ShopStockItem | null {
  const item = getDb().stockItems.find(
    (entry) => entry.id === itemId && entry.shopId === shopId
  );
  if (!item) return null;
  const copy = { ...item };
  if (actorRole === 'SHOP_CASHIER') {
    delete copy.shopBasePriceLkr;
    delete copy.priceChangeFlaggedForAdmin;
  }
  return copy;
}

export function createShopStockItem(
  shopId: string,
  input: CreateStockInput,
  actorRole: ShopRole,
  actorId = 'usr-owner',
  actorName = 'Shop Owner'
): StoreMutationResult<ShopStockItem> {
  if (actorRole !== 'SHOP_OWNER') {
    return {
      ok: false,
      status: 403,
      error: 'Only Shop Owner can register new SKU items and shop base prices',
    };
  }

  if (
    input.counterRetailPriceLkr < input.shopBasePriceLkr &&
    !input.allowBelowBase
  ) {
    return {
      ok: false,
      status: 400,
      error:
        'Counter retail price cannot be lower than the shop base supply price without owner override',
    };
  }

  const db = getDb();
  const duplicate = db.stockItems.find(
    (item) =>
      item.shopId === shopId &&
      (item.sku.toLowerCase() === input.sku.toLowerCase() ||
        item.barcode === input.barcode)
  );
  if (duplicate) {
    return {
      ok: false,
      status: 409,
      error: 'An item with this SKU or barcode already exists in your shop',
    };
  }

  const now = new Date().toISOString();
  const newItem: ShopStockItem = {
    id: `stk-${shopId.toLowerCase()}-${randomUUID()}`,
    shopId,
    sku: input.sku,
    manufacturerPartNumber: input.manufacturerPartNumber,
    barcode: input.barcode,
    name: input.name,
    brand: input.brand,
    category: input.category,
    rackLocation: input.rackLocation,
    vehicleFitmentSummary: input.vehicleFitmentSummary,
    stockQty: input.stockQty,
    reservedOnlineQty: 0,
    lowStockThreshold: input.lowStockThreshold,
    shopBasePriceLkr: input.shopBasePriceLkr,
    counterRetailPriceLkr: input.counterRetailPriceLkr,
    lastArrivalDate: input.lastArrivalDate,
    expectedArrivalDate:
      input.expectedArrivalDate && input.expectedArrivalDate.length > 0
        ? input.expectedArrivalDate
        : undefined,
    incomingQty: input.incomingQty,
    syncStatus: computeSyncStatus({
      stockQty: input.stockQty,
      lowStockThreshold: input.lowStockThreshold,
      incomingQty: input.incomingQty,
    }),
    priceChangeFlaggedForAdmin: true,
    updatedAt: now,
  };

  db.stockItems.unshift(newItem);

  recordAuditLog({
    shopId,
    actorId,
    actorName,
    actorRole,
    action: 'STOCK_CREATE',
    entityType: 'STOCK',
    entityId: newItem.id,
    summary: `Registered SKU ${newItem.sku} (${newItem.name}) with base price ${newItem.shopBasePriceLkr} LKR, retail ${newItem.counterRetailPriceLkr} LKR`,
    details: {
      sku: newItem.sku,
      stockQty: newItem.stockQty,
      shopBasePriceLkr: newItem.shopBasePriceLkr,
      counterRetailPriceLkr: newItem.counterRetailPriceLkr,
    },
  });

  return { ok: true, data: { ...newItem } };
}

export function updateShopStockItem(
  shopId: string,
  itemId: string,
  input: UpdateStockInput,
  actorRole: ShopRole,
  actorId = 'usr-unknown',
  actorName = 'Staff'
): StoreMutationResult<ShopStockItem> {
  const db = getDb();
  const item = db.stockItems.find(
    (entry) => entry.id === itemId && entry.shopId === shopId
  );
  if (!item) {
    return {
      ok: false,
      status: 404,
      error: 'Stock item not found for your partner shop',
    };
  }

  // Cashier cannot edit on-hand qty or counter price (owner only); add "stock adjustment" with reason
  if (actorRole === 'SHOP_CASHIER') {
    if (
      input.stockQty !== undefined ||
      input.barcode !== undefined ||
      input.counterRetailPriceLkr !== undefined ||
      input.shopBasePriceLkr !== undefined
    ) {
      return {
        ok: false,
        status: 403,
        error:
          'Cashier cannot modify stock quantity or retail prices directly. Use stock adjustment for quantity corrections.',
      };
    }
  }

  if (
    input.shopBasePriceLkr !== undefined &&
    input.shopBasePriceLkr !== item.shopBasePriceLkr
  ) {
    if (actorRole !== 'SHOP_OWNER') {
      return {
        ok: false,
        status: 403,
        error: 'Only Shop Owner can modify the shop base supply price',
      };
    }
  }

  if (input.stockQty !== undefined && input.expectedStockQty !== undefined && input.expectedStockQty !== item.stockQty) {
    return { ok: false, status: 409, error: 'Stock changed. Refresh before editing the count.' };
  }
  if (input.barcode && db.stockItems.some((other) => other.shopId === shopId && other.id !== itemId && other.barcode === input.barcode)) {
    return { ok: false, status: 409, error: 'This barcode already belongs to another stock item' };
  }

  const targetBasePrice =
    input.shopBasePriceLkr !== undefined
      ? input.shopBasePriceLkr
      : (item.shopBasePriceLkr ?? 0);
  const targetCounterPrice =
    input.counterRetailPriceLkr !== undefined
      ? input.counterRetailPriceLkr
      : item.counterRetailPriceLkr;

  if (targetCounterPrice < targetBasePrice && !input.allowBelowBase) {
    return {
      ok: false,
      status: 400,
      error:
        'Counter retail price cannot be lower than the shop base supply price without owner override',
    };
  }

  if (input.stockQty !== undefined && input.stockQty < item.reservedOnlineQty) {
    return {
      ok: false,
      status: 400,
      error: `Stock cannot drop below ${item.reservedOnlineQty} units currently reserved for online sub-orders`,
    };
  }

  const previousBase = item.shopBasePriceLkr;
  const previousRetail = item.counterRetailPriceLkr;
  const previousQty = item.stockQty;

  if (input.shopBasePriceLkr !== undefined) {
    item.shopBasePriceLkr = input.shopBasePriceLkr;
    item.priceChangeFlaggedForAdmin = true;
  }
  if (input.counterRetailPriceLkr !== undefined) {
    item.counterRetailPriceLkr = input.counterRetailPriceLkr;
  }
  if (input.barcode !== undefined) item.barcode = input.barcode;
  if (input.rackLocation !== undefined) item.rackLocation = input.rackLocation;
  if (input.vehicleFitmentSummary !== undefined) {
    item.vehicleFitmentSummary = input.vehicleFitmentSummary;
  }
  if (input.stockQty !== undefined) item.stockQty = input.stockQty;
  if (input.lowStockThreshold !== undefined) {
    item.lowStockThreshold = input.lowStockThreshold;
  }
  if (input.lastArrivalDate !== undefined) {
    item.lastArrivalDate = input.lastArrivalDate;
  }
  if (input.expectedArrivalDate !== undefined) {
    item.expectedArrivalDate =
      input.expectedArrivalDate.length > 0 ? input.expectedArrivalDate : undefined;
  }
  if (input.incomingQty !== undefined) {
    item.incomingQty = input.incomingQty;
  }

  item.syncStatus = computeSyncStatus(item);
  item.updatedAt = new Date().toISOString();

  if (
    (input.shopBasePriceLkr !== undefined &&
      input.shopBasePriceLkr !== previousBase) ||
    (input.counterRetailPriceLkr !== undefined &&
      input.counterRetailPriceLkr !== previousRetail)
  ) {
    recordAuditLog({
      shopId,
      actorId,
      actorName,
      actorRole,
      action: 'STOCK_UPDATE',
      entityType: 'STOCK',
      entityId: item.id,
      summary: `Updated price for ${item.sku}: Base ${previousBase} -> ${item.shopBasePriceLkr}, Retail ${previousRetail} -> ${item.counterRetailPriceLkr}`,
      details: {
        sku: item.sku,
        previousBase,
        newBase: item.shopBasePriceLkr,
        previousRetail,
        newRetail: item.counterRetailPriceLkr,
      },
    });
  }

  if (input.stockQty !== undefined && input.stockQty !== previousQty) {
    recordAuditLog({
      shopId,
      actorId,
      actorName,
      actorRole,
      action: 'STOCK_UPDATE',
      entityType: 'STOCK',
      entityId: item.id,
      summary: `Direct stock edit for ${item.sku}: ${previousQty} -> ${item.stockQty}`,
      details: {
        sku: item.sku,
        previousQty,
        newQty: item.stockQty,
      },
    });
  }

  const resultItem = { ...item };
  if (actorRole === 'SHOP_CASHIER') {
    delete resultItem.shopBasePriceLkr;
    delete resultItem.priceChangeFlaggedForAdmin;
  }

  return { ok: true, data: resultItem };
}

export function adjustStockItemQty(
  shopId: string,
  itemId: string,
  input: StockAdjustmentInput,
  actorId: string,
  actorName: string,
  actorRole: ShopRole
): StoreMutationResult<{
  stockItem: ShopStockItem;
  adjustment: StockAdjustmentRecord;
}> {
  const db = getDb();
  const item = db.stockItems.find(
    (entry) => entry.id === itemId && entry.shopId === shopId
  );
  if (!item) {
    return {
      ok: false,
      status: 404,
      error: 'Stock item not found for your partner shop',
    };
  }

  const newQty = item.stockQty + input.deltaQty;
  if (newQty < 0) {
    return {
      ok: false,
      status: 400,
      error: `Stock quantity cannot drop below zero. Current stock: ${item.stockQty}`,
    };
  }
  if (newQty < item.reservedOnlineQty) {
    return {
      ok: false,
      status: 400,
      error: `Stock cannot drop below ${item.reservedOnlineQty} units currently reserved for online sub-orders`,
    };
  }
  if (newQty > 100000) {
    return {
      ok: false,
      status: 400,
      error: 'Stock quantity cannot exceed 100,000 units',
    };
  }

  const previousStockQty = item.stockQty;
  item.stockQty = newQty;
  item.syncStatus = computeSyncStatus(item);
  item.updatedAt = new Date().toISOString();

  const adjustment: StockAdjustmentRecord = {
    id: `adj-${shopId.toLowerCase()}-${Date.now()}`,
    shopId,
    stockItemId: item.id,
    sku: item.sku,
    deltaQty: input.deltaQty,
    previousStockQty,
    newStockQty: newQty,
    reason: input.reason,
    notes: input.notes,
    adjustedBy: actorName,
    adjustedByRole: actorRole,
    createdAt: new Date().toISOString(),
  };

  db.stockAdjustments.unshift(adjustment);

  recordAuditLog({
    shopId,
    actorId,
    actorName,
    actorRole,
    action: 'STOCK_ADJUST',
    entityType: 'STOCK',
    entityId: item.id,
    summary: `Stock adjusted for ${item.sku}: ${previousStockQty} -> ${newQty} (${input.deltaQty > 0 ? '+' : ''}${input.deltaQty}) [${input.reason}]`,
    details: {
      sku: item.sku,
      previousStockQty,
      deltaQty: input.deltaQty,
      newStockQty: newQty,
      reason: input.reason,
      notes: input.notes,
    },
  });

  const resultItem = { ...item };
  if (actorRole === 'SHOP_CASHIER') {
    delete resultItem.shopBasePriceLkr;
    delete resultItem.priceChangeFlaggedForAdmin;
  }

  return {
    ok: true,
    data: {
      stockItem: resultItem,
      adjustment,
    },
  };
}

export function listArrivalBatches(shopId: string): StockArrivalBatch[] {
  return getDb()
    .arrivalBatches.filter((batch) => batch.shopId === shopId)
    .map((batch) => ({ ...batch }));
}

export function createArrivalBatch(
  shopId: string,
  actorName: string,
  actorRole: ShopRole,
  input: CreateArrivalInput,
  actorId = 'usr-unknown'
): StoreMutationResult<{ batch: StockArrivalBatch; stockItem: ShopStockItem }> {
  const db = getDb();
  const stockItem = db.stockItems.find(
    (entry) => entry.id === input.stockItemId && entry.shopId === shopId
  );
  if (!stockItem) {
    return {
      ok: false,
      status: 404,
      error: 'Target stock item was not found in your partner shop',
    };
  }

  const todayColombo = getColomboDate();
  if (input.status === 'SCHEDULED' && input.arrivalDate < todayColombo) {
    return {
      ok: false,
      status: 400,
      error: `Scheduled arrival date cannot be in the past (${todayColombo} in Asia/Colombo)`,
    };
  }
  if (input.status === 'ARRIVED' && input.arrivalDate > todayColombo) {
    return {
      ok: false,
      status: 400,
      error: `Arrived date cannot be in the future (${todayColombo} in Asia/Colombo)`,
    };
  }

  if (
    input.unitBasePriceLkr !== stockItem.shopBasePriceLkr &&
    actorRole !== 'SHOP_OWNER'
  ) {
    return {
      ok: false,
      status: 403,
      error: 'Only Shop Owner can submit a batch with an updated unit base price',
    };
  }

  const currentBase = stockItem.shopBasePriceLkr ?? 0;
  if (currentBase > 0) {
    const diffRatio =
      Math.abs(input.unitBasePriceLkr - currentBase) / currentBase;
    if (diffRatio > 0.3 && !input.confirmPriceDiscrepancy) {
      return {
        ok: false,
        status: 400,
        error: `Arrival unit price (${input.unitBasePriceLkr} LKR) differs by ${Math.round(diffRatio * 100)}% from current base price (${currentBase} LKR). Confirmation required.`,
      };
    }
  }

  const shop = db.shops[shopId];
  const seq = db.batchSeqByShop[shopId] ?? 1;
  db.batchSeqByShop[shopId] = seq + 1;
  const shopTag = shop?.code.split('-')[0] ?? shopId;
  const batchCode = `GRN-${shopTag}-2026-${String(seq).padStart(3, '0')}`;
  const today = getColomboDate();

  const batch: StockArrivalBatch = {
    id: `arr-${shopId.toLowerCase()}-${Date.now()}`,
    batchCode,
    shopId,
    stockItemId: stockItem.id,
    sku: stockItem.sku,
    partName: stockItem.name,
    supplierName: input.supplierName,
    qty: input.qty,
    unitBasePriceLkr: input.unitBasePriceLkr,
    arrivalDate: input.arrivalDate,
    status: input.status,
    notes: input.notes,
    createdBy: actorName,
    createdAt: today,
    receivedAt: input.status === 'ARRIVED' ? input.arrivalDate : undefined,
  };

  db.arrivalBatches.unshift(batch);

  if (input.status === 'ARRIVED') {
    stockItem.stockQty += input.qty;
    stockItem.lastArrivalDate = input.arrivalDate;
    if (input.unitBasePriceLkr !== stockItem.shopBasePriceLkr) {
      stockItem.shopBasePriceLkr = input.unitBasePriceLkr;
      stockItem.priceChangeFlaggedForAdmin = true;
    }
    refreshStockExpectedArrival(db, stockItem);
  } else {
    refreshStockExpectedArrival(db, stockItem);
  }
  stockItem.updatedAt = new Date().toISOString();

  recordAuditLog({
    shopId,
    actorId,
    actorName,
    actorRole,
    action: input.status === 'ARRIVED' ? 'ARRIVAL_RECEIVE' : 'ARRIVAL_CREATE',
    entityType: 'ARRIVAL',
    entityId: batch.id,
    summary: `${input.status === 'ARRIVED' ? 'Received' : 'Scheduled'} arrival batch ${batchCode} (${input.qty}x ${stockItem.sku})`,
    details: {
      batchCode,
      sku: stockItem.sku,
      qty: input.qty,
      unitBasePriceLkr: input.unitBasePriceLkr,
      arrivalDate: input.arrivalDate,
      status: input.status,
    },
  });

  return {
    ok: true,
    data: {
      batch: { ...batch },
      stockItem: { ...stockItem },
    },
  };
}

export function updateArrivalBatchStatus(
  shopId: string,
  batchId: string,
  actorRole: ShopRole,
  status: 'ARRIVED' | 'CANCELLED',
  arrivalDate?: string,
  actorId = 'usr-unknown',
  actorName = 'Staff'
): StoreMutationResult<{ batch: StockArrivalBatch; stockItem?: ShopStockItem }> {
  const db = getDb();
  const batch = db.arrivalBatches.find(
    (entry) => entry.id === batchId && entry.shopId === shopId
  );
  if (!batch) {
    return {
      ok: false,
      status: 404,
      error: 'Arrival batch not found in your partner shop',
    };
  }
  if (batch.status !== 'SCHEDULED') {
    return {
      ok: false,
      status: 409,
      error: `Arrival batch ${batch.batchCode} is already ${batch.status}`,
    };
  }

  const todayColombo = getColomboDate();
  const effectiveDate = arrivalDate ?? todayColombo;
  if (status === 'ARRIVED' && effectiveDate > todayColombo) {
    return {
      ok: false,
      status: 400,
      error: `Arrived date cannot be in the future (${todayColombo} in Asia/Colombo)`,
    };
  }

  const stockItem = db.stockItems.find(
    (entry) => entry.id === batch.stockItemId && entry.shopId === shopId
  );

  if (
    status === 'ARRIVED' &&
    stockItem &&
    batch.unitBasePriceLkr !== stockItem.shopBasePriceLkr &&
    actorRole !== 'SHOP_OWNER'
  ) {
    return {
      ok: false,
      status: 403,
      error: 'Only Shop Owner can receive a batch that modifies base supply price',
    };
  }

  batch.status = status;
  if (status === 'ARRIVED') {
    const receivedDate = effectiveDate;
    batch.receivedAt = receivedDate;
    batch.arrivalDate = receivedDate;
    if (stockItem) {
      stockItem.stockQty += batch.qty;
      stockItem.lastArrivalDate = receivedDate;
      if (batch.unitBasePriceLkr !== stockItem.shopBasePriceLkr) {
        stockItem.shopBasePriceLkr = batch.unitBasePriceLkr;
        stockItem.priceChangeFlaggedForAdmin = true;
      }
      refreshStockExpectedArrival(db, stockItem);
      stockItem.updatedAt = new Date().toISOString();
    }
  } else if (stockItem) {
    refreshStockExpectedArrival(db, stockItem);
    stockItem.updatedAt = new Date().toISOString();
  }

  recordAuditLog({
    shopId,
    actorId,
    actorName,
    actorRole,
    action: status === 'ARRIVED' ? 'ARRIVAL_RECEIVE' : 'ARRIVAL_CREATE',
    entityType: 'ARRIVAL',
    entityId: batch.id,
    summary: `Updated arrival batch ${batch.batchCode} to ${status}`,
    details: {
      batchCode: batch.batchCode,
      status,
      arrivalDate: batch.arrivalDate,
    },
  });

  return {
    ok: true,
    data: {
      batch: { ...batch },
      stockItem: stockItem ? { ...stockItem } : undefined,
    },
  };
}

export function checkoutPosSale(
  shopId: string,
  cashierName: string,
  input: CheckoutInput,
  actorRole: ShopRole = 'SHOP_CASHIER',
  actorId = 'usr-unknown'
): StoreMutationResult<{ invoice: PosInvoice; updatedStock: ShopStockItem[] }> {
  const db = getDb();
  const shop = db.shops[shopId];
  if (!shop) {
    return { ok: false, status: 404, error: 'Partner shop not found' };
  }

  // Credit payment requirement: customer name (not anonymous/walk-in) and phone
  if (input.paymentMode === 'CREDIT') {
    const trimmedName = (input.customerName || '').trim();
    const isWalkIn =
      !trimmedName ||
      trimmedName.toLowerCase() === 'walk-in customer' ||
      trimmedName.toLowerCase() === 'anonymous';
    const hasPhone = Boolean(
      input.customerPhone &&
        input.customerPhone.trim() &&
        isValidSlPhone(input.customerPhone)
    );
    if (isWalkIn || !hasPhone) {
      return {
        ok: false,
        status: 400,
        error:
          'CREDIT payment requires a named registered customer and a valid contact phone number',
      };
    }
  }

  const requestedTotals = new Map<string, number>();
  for (const line of input.lines) {
    requestedTotals.set(
      line.stockItemId,
      (requestedTotals.get(line.stockItemId) ?? 0) + line.qty
    );
  }

  const itemMap = new Map<string, ShopStockItem>();
  for (const [stockItemId, totalQty] of requestedTotals.entries()) {
    const item = db.stockItems.find(
      (entry) => entry.id === stockItemId && entry.shopId === shopId
    );
    if (!item) {
      return {
        ok: false,
        status: 404,
        error: `Part ${stockItemId} does not belong to your partner shop`,
      };
    }
    if (item.counterRetailPriceLkr <= 0) {
      return { ok: false, status: 409, error: `Set a counter price for ${item.sku} before selling it` };
    }
    const availableForWalkIn = Math.max(0, item.stockQty - item.reservedOnlineQty);
    if (totalQty > availableForWalkIn) {
      return {
        ok: false,
        status: 409,
        error: `Insufficient walk-in stock for ${item.sku}. Available: ${availableForWalkIn} (${item.reservedOnlineQty} reserved for online orders).`,
      };
    }
    itemMap.set(stockItemId, item);
  }

  const lineDiscounts = new Map<string, number>();
  for (const line of input.lines) {
    const discount = line.discountLkr ?? 0;
    if (discount > itemMap.get(line.stockItemId)!.counterRetailPriceLkr * line.qty) {
      return { ok: false, status: 400, error: 'Line discount cannot exceed the line total' };
    }
    lineDiscounts.set(line.stockItemId, (lineDiscounts.get(line.stockItemId) ?? 0) + discount);
  }
  const totalDiscountLkr = input.discountLkr +
    Array.from(lineDiscounts.values()).reduce((sum, discount) => sum + discount, 0);
  const invoiceLines: PosInvoiceLine[] = [];
  let subtotalLkr = 0;

  for (const [stockItemId, qty] of requestedTotals.entries()) {
    const item = itemMap.get(stockItemId)!;
    const lineTotalLkr = item.counterRetailPriceLkr * qty;
    subtotalLkr += lineTotalLkr;
    invoiceLines.push({
      stockItemId: item.id,
      sku: item.sku,
      partName: item.name,
      qty,
      unitPriceLkr: item.counterRetailPriceLkr,
      lineTotalLkr,
      discountLkr: lineDiscounts.get(stockItemId) || undefined,
    });
  }

  if (totalDiscountLkr > subtotalLkr) {
    return {
      ok: false,
      status: 400,
      error: 'Counter discount cannot exceed the invoice subtotal',
    };
  }

  // Cashier discount cap (e.g. 5%); owner PIN/approval above the cap
  if (actorRole === 'SHOP_CASHIER') {
    const maxCashierDiscount = Math.round(subtotalLkr * 0.05);
    if (totalDiscountLkr > maxCashierDiscount) {
      const isAuthorized = verifyOwnerPin(shopId, input.ownerPin);
      if (!isAuthorized) {
        return {
          ok: false,
          status: 403,
          error: `Cashier discount cannot exceed 5% (${maxCashierDiscount} LKR) without valid Shop Owner PIN authorization`,
        };
      }
    }
  }

  const grandTotalLkr = subtotalLkr - totalDiscountLkr;
  if (
    input.paymentMode === 'CASH' &&
    input.amountTenderedLkr !== undefined &&
    input.amountTenderedLkr < grandTotalLkr
  ) {
    return {
      ok: false,
      status: 400,
      error: 'Cash tendered is less than the grand total payable',
    };
  }

  // Atomic commit after all validations succeeded
  const updatedStock: ShopStockItem[] = [];
  const now = new Date().toISOString();
  for (const [stockItemId, qty] of requestedTotals.entries()) {
    const item = itemMap.get(stockItemId)!;
    item.stockQty -= qty;
    item.syncStatus = computeSyncStatus(item);
    item.updatedAt = now;
    const copy = { ...item };
    if (actorRole === 'SHOP_CASHIER') {
      delete copy.shopBasePriceLkr;
      delete copy.priceChangeFlaggedForAdmin;
    }
    updatedStock.push(copy);
  }

  const seq = db.invoiceSeqByShop[shopId] ?? 1001;
  db.invoiceSeqByShop[shopId] = seq + 1;
  const invoiceNumber = `INV-${shopId}-${getColomboDate().slice(0, 4)}-${String(seq).padStart(4, '0')}`;
  const tendered =
    input.paymentMode === 'CASH'
      ? input.amountTenderedLkr ?? grandTotalLkr
      : undefined;

  const invoice: PosInvoice = {
    id: `inv-${shopId.toLowerCase()}-${seq}`,
    invoiceNumber,
    shopId,
    shopName: shop.name,
    shopAddress: shop.address,
    shopPhone: shop.phone,
    shopBrNumber: shop.brNumber,
    cashierName,
    customerName: input.customerName,
    customerPhone: input.customerPhone || undefined,
    vehicleReg: input.vehicleReg || undefined,
    paymentMode: input.paymentMode,
    lines: invoiceLines,
    subtotalLkr,
    discountLkr: totalDiscountLkr,
    grandTotalLkr,
    amountTenderedLkr: tendered,
    changeDueLkr: tendered !== undefined ? tendered - grandTotalLkr : undefined,
    printFormat: input.printFormat ?? shop.defaultPrintFormat,
    createdAt: now,
  };

  db.invoices.unshift(invoice);

  // Auto-save sale to customer profile on checkout
  if (input.customerPhone && input.customerPhone.trim()) {
    const phone = input.customerPhone.trim();
    let customer = db.customers.find(
      (c) => c.shopId === shopId && c.phone === phone
    );
    const todayColombo = getColomboDate();

    if (!customer) {
      const isWalkInName =
        !input.customerName ||
        input.customerName.trim().toLowerCase() === 'walk-in customer' ||
        input.customerName.trim().toLowerCase() === 'anonymous';
      const custName = isWalkInName
        ? `Customer ${phone.slice(-4)}`
        : input.customerName.trim();
      customer = {
        id: `cus-${shopId.toLowerCase()}-${Date.now()}`,
        shopId,
        name: custName,
        phone,
        vehicleRegs:
          input.vehicleReg && input.vehicleReg.trim()
            ? [input.vehicleReg.trim()]
            : [],
        outstandingCreditLkr:
          input.paymentMode === 'CREDIT' ? grandTotalLkr : 0,
        totalSpendLkr: grandTotalLkr,
        visitCount: 1,
        lastVisitDate: todayColombo,
        createdAt: now,
        updatedAt: now,
      };
      db.customers.unshift(customer);
    } else {
      customer.totalSpendLkr += grandTotalLkr;
      customer.visitCount += 1;
      customer.lastVisitDate = todayColombo;
      customer.updatedAt = now;
      if (input.paymentMode === 'CREDIT') {
        customer.outstandingCreditLkr += grandTotalLkr;
      }
      if (
        input.vehicleReg &&
        input.vehicleReg.trim() &&
        !customer.vehicleRegs.includes(input.vehicleReg.trim())
      ) {
        customer.vehicleRegs.push(input.vehicleReg.trim());
      }
      if (
        customer.name.startsWith('Customer ') &&
        input.customerName &&
        !input.customerName.toLowerCase().includes('walk-in')
      ) {
        customer.name = input.customerName.trim();
      }
    }
  }

  recordAuditLog({
    shopId,
    actorId,
    actorName: cashierName,
    actorRole,
    action: 'POS_SALE',
    entityType: 'INVOICE',
    entityId: invoice.id,
    summary: `POS Sale ${invoiceNumber}: ${grandTotalLkr} LKR (subtotal: ${subtotalLkr}, discount: ${totalDiscountLkr}, mode: ${input.paymentMode})`,
    details: {
      invoiceNumber,
      grandTotalLkr,
      subtotalLkr,
      discountLkr: totalDiscountLkr,
      paymentMode: input.paymentMode,
      linesCount: invoiceLines.length,
      ownerPinUsed: Boolean(input.ownerPin),
    },
  });

  return {
    ok: true,
    data: {
      invoice: { ...invoice },
      updatedStock,
    },
  };
}

export function listInvoices(shopId: string): PosInvoice[] {
  return getDb()
    .invoices.filter((inv) => inv.shopId === shopId)
    .map((inv) => ({ ...inv }));
}

export function listOnlineSubOrders(
  shopId: string,
  actorRole?: ShopRole
): ShopOnlineSubOrder[] {
  return getDb()
    .onlineOrders.filter((ord) => ord.shopId === shopId)
    .map((ord) => {
      const copy = { ...ord };
      if (actorRole === 'SHOP_CASHIER') {
        delete copy.shopBasePayoutLkr;
        copy.lines = copy.lines.map((l) => {
          const lineCopy = { ...l };
          delete lineCopy.shopBaseUnitLkr;
          delete lineCopy.lineBasePayoutLkr;
          return lineCopy;
        });
      }
      return copy;
    });
}

const NEXT_STRICT_STATUS: Record<
  OnlineSubOrderStatus,
  OnlineSubOrderStatus | null
> = {
  NEW_ORDER: 'PACKING',
  PACKING: 'READY_FOR_COURIER',
  READY_FOR_COURIER: 'HANDED_OVER',
  HANDED_OVER: null,
};

export function updateOnlineSubOrderStatus(
  shopId: string,
  subOrderId: string,
  input: {
    status: 'PACKING' | 'READY_FOR_COURIER' | 'HANDED_OVER';
    waybillCode?: string;
  },
  actorId = 'usr-unknown',
  actorName = 'Staff',
  actorRole: ShopRole = 'SHOP_OWNER'
): StoreMutationResult<ShopOnlineSubOrder> {
  const db = getDb();
  const subOrder = db.onlineOrders.find(
    (entry) => entry.id === subOrderId && entry.shopId === shopId
  );
  if (!subOrder) {
    return {
      ok: false,
      status: 404,
      error: 'Online sub-order not found for your partner shop',
    };
  }

  if (subOrder.status === 'HANDED_OVER') {
    return {
      ok: false,
      status: 409,
      error: `Sub-order ${subOrder.subOrderNumber} has already been handed over to courier`,
    };
  }

  const expectedNext = NEXT_STRICT_STATUS[subOrder.status];
  if (input.status !== expectedNext) {
    return {
      ok: false,
      status: 400,
      error: `Invalid transition from ${subOrder.status} to ${input.status}. Must proceed one step at a time: NEW_ORDER -> PACKING -> READY_FOR_COURIER -> HANDED_OVER. Next allowed status is ${expectedNext ?? 'none'}.`,
    };
  }

  const effectiveWaybill = input.waybillCode ?? subOrder.waybillCode;
  if (
    (input.status === 'READY_FOR_COURIER' || input.status === 'HANDED_OVER') &&
    !effectiveWaybill
  ) {
    return {
      ok: false,
      status: 400,
      error: 'Enter the SpareSell / Courier Waybill code before dispatch handover',
    };
  }

  const now = new Date().toISOString();
  if (input.waybillCode) {
    subOrder.waybillCode = input.waybillCode;
  }
  const previousStatus = subOrder.status;
  subOrder.status = input.status;
  subOrder.updatedAt = now;

  if (input.status === 'HANDED_OVER') {
    for (const line of subOrder.lines) {
      const stockItem = db.stockItems.find(
        (entry) => entry.id === line.stockItemId && entry.shopId === shopId
      );
      if (stockItem) {
        stockItem.reservedOnlineQty = Math.max(
          0,
          stockItem.reservedOnlineQty - line.qty
        );
        stockItem.stockQty = Math.max(0, stockItem.stockQty - line.qty);
        stockItem.syncStatus = computeSyncStatus(stockItem);
        stockItem.updatedAt = now;
      }
    }
  }

  recordAuditLog({
    shopId,
    actorId,
    actorName,
    actorRole,
    action: 'ONLINE_ORDER_ADVANCE',
    entityType: 'ONLINE_ORDER',
    entityId: subOrder.id,
    summary: `Online sub-order ${subOrder.subOrderNumber} status advanced: ${previousStatus} -> ${input.status}`,
    details: {
      subOrderNumber: subOrder.subOrderNumber,
      previousStatus,
      newStatus: input.status,
      waybillCode: subOrder.waybillCode,
    },
  });

  const orderCopy = { ...subOrder };
  if (actorRole === 'SHOP_CASHIER') {
    delete orderCopy.shopBasePayoutLkr;
    orderCopy.lines = orderCopy.lines.map((l) => {
      const lineCopy = { ...l };
      delete lineCopy.shopBaseUnitLkr;
      delete lineCopy.lineBasePayoutLkr;
      return lineCopy;
    });
  }

  return { ok: true, data: orderCopy };
}

export function getDashboardSummary(shopId: string): ShopDashboardSummary | null {
  const db = getDb();
  const shop = db.shops[shopId];
  if (!shop) return null;

  const todayPrefix = getColomboDate();
  const stock = listShopStock(shopId);
  const arrivals = listArrivalBatches(shopId);
  const invoices = listInvoices(shopId);
  const orders = listOnlineSubOrders(shopId);

  const todayInvoices = invoices.filter((inv) =>
    !inv.voided && getColomboDate(new Date(inv.createdAt)) === todayPrefix
  );
  const lowStockItems = stock.filter(
    (s) =>
      s.syncStatus === 'LOW_STOCK' ||
      s.syncStatus === 'OUT_OF_STOCK' ||
      s.syncStatus === 'INCOMING_ONLY'
  );
  const upcomingArrivals = arrivals.filter((b) => b.status === 'SCHEDULED');
  const urgentOnlineOrders = orders.filter((o) => o.status !== 'HANDED_OVER');

  return {
    shop: { ...shop },
    todayWalkInSalesLkr: todayInvoices.reduce((sum, i) => sum + i.grandTotalLkr, 0),
    todayWalkInInvoicesCount: todayInvoices.length,
    totalStockUnits: stock.reduce((sum, s) => sum + s.stockQty, 0),
    totalReservedOnlineUnits: stock.reduce(
      (sum, s) => sum + s.reservedOnlineQty,
      0
    ),
    lowStockCount: stock.filter((s) => s.syncStatus === 'LOW_STOCK').length,
    outOfStockCount: stock.filter(
      (s) =>
        s.syncStatus === 'OUT_OF_STOCK' || s.syncStatus === 'INCOMING_ONLY'
    ).length,
    scheduledArrivalsCount: upcomingArrivals.length,
    pendingOnlineSubOrdersCount: urgentOnlineOrders.length,
    flaggedPriceUpdatesCount: stock.filter((s) => s.priceChangeFlaggedForAdmin)
      .length,
    lowStockItems: lowStockItems.slice(0, 6),
    upcomingArrivals: upcomingArrivals.slice(0, 5),
    recentInvoices: invoices.slice(0, 5),
    urgentOnlineOrders: urgentOnlineOrders.slice(0, 5),
  };
}

// ==========================================
// Customer Records (CRM) Operations
// ==========================================

export function listShopCustomers(
  shopId: string,
  query?: string
): ShopCustomer[] {
  const db = getDb();
  let customers = db.customers.filter((c) => c.shopId === shopId);
  if (query && query.trim()) {
    const q = query.trim().toLowerCase();
    customers = customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.phone.includes(q) ||
        c.vehicleRegs.some((v) => v.toLowerCase().includes(q))
    );
  }
  return customers.map((c) => ({ ...c, vehicleRegs: [...c.vehicleRegs] }));
}

export function getShopCustomer(
  shopId: string,
  customerId: string
): ShopCustomer | null {
  const c = getDb().customers.find(
    (entry) => entry.id === customerId && entry.shopId === shopId
  );
  return c ? { ...c, vehicleRegs: [...c.vehicleRegs] } : null;
}

export function findCustomerByPhoneOrVehicle(
  shopId: string,
  identifier: string
): ShopCustomer | null {
  const clean = identifier.trim().toLowerCase();
  if (!clean) return null;
  const c = getDb().customers.find(
    (entry) =>
      entry.shopId === shopId &&
      (entry.phone === clean ||
        entry.phone.endsWith(clean) ||
        entry.vehicleRegs.some((v) => v.toLowerCase().replace(/\s/g, '') === clean.replace(/\s/g, '')))
  );
  return c ? { ...c, vehicleRegs: [...c.vehicleRegs] } : null;
}

export function createShopCustomer(
  shopId: string,
  input: {
    name: string;
    phone: string;
    vehicleRegs?: string[];
    email?: string;
    address?: string;
    notes?: string;
    outstandingCreditLkr?: number;
  },
  actorId = 'usr-unknown',
  actorName = 'Staff',
  actorRole: ShopRole = 'SHOP_CASHIER'
): StoreMutationResult<ShopCustomer> {
  const db = getDb();
  const existing = db.customers.find(
    (c) => c.shopId === shopId && c.phone === input.phone.trim()
  );
  if (existing) {
    return {
      ok: false,
      status: 409,
      error: `A customer with phone number ${input.phone} already exists in your shop (${existing.name})`,
    };
  }

  const now = new Date().toISOString();
  const customer: ShopCustomer = {
    id: `cus-${shopId.toLowerCase()}-${Date.now()}`,
    shopId,
    name: input.name.trim(),
    phone: input.phone.trim(),
    vehicleRegs: (input.vehicleRegs || []).map((v) => v.trim()).filter(Boolean),
    email: input.email ? input.email.trim() : undefined,
    address: input.address ? input.address.trim() : undefined,
    notes: input.notes ? input.notes.trim() : undefined,
    outstandingCreditLkr: input.outstandingCreditLkr ?? 0,
    totalSpendLkr: 0,
    visitCount: 0,
    createdAt: now,
    updatedAt: now,
  };

  db.customers.unshift(customer);

  recordAuditLog({
    shopId,
    actorId,
    actorName,
    actorRole,
    action: 'CUSTOMER_CREATE',
    entityType: 'CUSTOMER',
    entityId: customer.id,
    summary: `Registered customer ${customer.name} (${customer.phone})`,
    details: {
      phone: customer.phone,
      vehicleRegs: customer.vehicleRegs,
    },
  });

  return { ok: true, data: { ...customer, vehicleRegs: [...customer.vehicleRegs] } };
}

export function updateShopCustomer(
  shopId: string,
  customerId: string,
  input: {
    name?: string;
    phone?: string;
    vehicleRegs?: string[];
    email?: string;
    address?: string;
    notes?: string;
    outstandingCreditLkr?: number;
  },
  actorId = 'usr-unknown',
  actorName = 'Staff',
  actorRole: ShopRole = 'SHOP_CASHIER'
): StoreMutationResult<ShopCustomer> {
  const db = getDb();
  const customer = db.customers.find(
    (c) => c.id === customerId && c.shopId === shopId
  );
  if (!customer) {
    return { ok: false, status: 404, error: 'Customer not found' };
  }

  if (input.phone !== undefined && input.phone !== customer.phone) {
    const duplicate = db.customers.find(
      (c) => c.shopId === shopId && c.id !== customerId && c.phone === input.phone
    );
    if (duplicate) {
      return {
        ok: false,
        status: 409,
        error: `Phone number ${input.phone} is already used by another customer (${duplicate.name})`,
      };
    }
    customer.phone = input.phone;
  }

  if (input.name !== undefined) customer.name = input.name;
  if (input.vehicleRegs !== undefined) {
    customer.vehicleRegs = input.vehicleRegs.map((v) => v.trim()).filter(Boolean);
  }
  if (input.email !== undefined) customer.email = input.email || undefined;
  if (input.address !== undefined) customer.address = input.address || undefined;
  if (input.notes !== undefined) customer.notes = input.notes || undefined;
  if (input.outstandingCreditLkr !== undefined) {
    customer.outstandingCreditLkr = input.outstandingCreditLkr;
  }
  customer.updatedAt = new Date().toISOString();

  recordAuditLog({
    shopId,
    actorId,
    actorName,
    actorRole,
    action: 'CUSTOMER_UPDATE',
    entityType: 'CUSTOMER',
    entityId: customer.id,
    summary: `Updated profile for ${customer.name}`,
    details: { ...input },
  });

  return { ok: true, data: { ...customer, vehicleRegs: [...customer.vehicleRegs] } };
}

export function getCustomerPurchaseHistory(
  shopId: string,
  customerPhone: string
): CustomerPurchaseRecord[] {
  const db = getDb();
  const records: CustomerPurchaseRecord[] = [];
  const cleanPhone = customerPhone.trim();

  for (const inv of db.invoices) {
    if (!inv.voided && inv.shopId === shopId && inv.customerPhone === cleanPhone) {
      for (const line of inv.lines) {
        records.push({
          invoiceId: inv.id,
          invoiceNumber: inv.invoiceNumber,
          date: inv.createdAt,
          stockItemId: line.stockItemId,
          sku: line.sku,
          partName: line.partName,
          qty: line.qty,
          unitPriceLkr: line.unitPriceLkr,
          lineTotalLkr: line.lineTotalLkr,
          paymentMode: inv.paymentMode,
          vehicleReg: inv.vehicleReg,
        });
      }
    }
  }

  return records.sort((a, b) => b.date.localeCompare(a.date));
}

export function checkCustomerPartPreviousPurchase(
  shopId: string,
  customerPhone: string,
  stockItemId: string
): { purchased: boolean; date?: string; invoiceNumber?: string } {
  const history = getCustomerPurchaseHistory(shopId, customerPhone);
  const found = history.find((h) => h.stockItemId === stockItemId);
  if (found) {
    return {
      purchased: true,
      date: found.date.slice(0, 10),
      invoiceNumber: found.invoiceNumber,
    };
  }
  return { purchased: false };
}

// ==========================================
// Parked Bills (Hold / Resume)
// ==========================================

export function listParkedBills(shopId: string): ParkedPosBill[] {
  return getDb()
    .parkedBills.filter((b) => b.shopId === shopId)
    .map((b) => ({ ...b, lines: [...b.lines] }));
}

export function parkPosBill(
  shopId: string,
  input: {
    label: string;
    customerName: string;
    customerPhone?: string;
    vehicleReg?: string;
    paymentMode: PosInvoice['paymentMode'];
    discountLkr: number;
    lines: Array<{
      stockItemId: string;
      qty: number;
      unitPriceLkr: number;
      discountLkr?: number;
    }>;
  },
  actorName: string
): StoreMutationResult<ParkedPosBill> {
  const db = getDb();
  const parkedBill: ParkedPosBill = {
    id: `park-${shopId.toLowerCase()}-${Date.now()}`,
    shopId,
    label: input.label.trim(),
    customerName: input.customerName.trim(),
    customerPhone: input.customerPhone?.trim() || undefined,
    vehicleReg: input.vehicleReg?.trim() || undefined,
    paymentMode: input.paymentMode,
    discountLkr: input.discountLkr,
    lines: input.lines.map((l) => ({ ...l })),
    parkedAt: new Date().toISOString(),
    parkedBy: actorName,
  };

  db.parkedBills.unshift(parkedBill);

  recordAuditLog({
    shopId,
    actorId: 'cashier',
    actorName,
    actorRole: 'SHOP_CASHIER',
    action: 'BILL_PARK',
    entityType: 'INVOICE',
    entityId: parkedBill.id,
    summary: `Parked POS bill "${parkedBill.label}" for ${parkedBill.customerName} (${parkedBill.lines.length} lines)`,
    details: {
      customerName: parkedBill.customerName,
      linesCount: parkedBill.lines.length,
    },
  });

  return { ok: true, data: parkedBill };
}

export function deleteParkedBill(shopId: string, id: string): boolean {
  const db = getDb();
  const idx = db.parkedBills.findIndex(
    (b) => b.id === id && b.shopId === shopId
  );
  if (idx !== -1) {
    db.parkedBills.splice(idx, 1);
    return true;
  }
  return false;
}

// ==========================================
// Returns & Invoice Void
// ==========================================

export function voidPosInvoice(
  shopId: string,
  invoiceId: string,
  reason: string,
  restoreStock = false,
  actorId = 'usr-unknown',
  actorName = 'Staff',
  actorRole: ShopRole = 'SHOP_OWNER'
): StoreMutationResult<{ invoice: PosInvoice; restoredStock: ShopStockItem[] }> {
  if (actorRole !== 'SHOP_OWNER') return { ok: false, status: 403, error: 'Only the shop owner can void invoices' };
  const db = getDb();
  const invoice = db.invoices.find(
    (inv) => inv.id === invoiceId && inv.shopId === shopId
  );
  if (!invoice) {
    return { ok: false, status: 404, error: 'Invoice not found' };
  }
  if (invoice.returns?.length) {
    return { ok: false, status: 409, error: 'Use item returns for the remaining quantities on this invoice' };
  }
  if (invoice.voided) {
    return {
      ok: false,
      status: 409,
      error: `Invoice ${invoice.invoiceNumber} has already been voided`,
    };
  }

  if (restoreStock && invoice.lines.some((line) =>
    !db.stockItems.some((item) => item.shopId === shopId && item.id === line.stockItemId)
  )) {
    return { ok: false, status: 409, error: 'One or more original stock items are unavailable for restoration' };
  }

  const now = new Date().toISOString();
  invoice.voided = true;
  invoice.voidedAt = now;
  invoice.voidReason = reason;
  invoice.voidedBy = actorName;

  const restoredStock: ShopStockItem[] = [];

  // Restore inventory if requested
  if (restoreStock) {
    for (const line of invoice.lines) {
      const item = db.stockItems.find(
        (entry) => entry.id === line.stockItemId && entry.shopId === shopId
      );
      if (item) {
        item.stockQty += line.qty;
        item.syncStatus = computeSyncStatus(item);
        item.updatedAt = now;
        restoredStock.push({ ...item });
      }
    }
  }

  // Reverse the customer ledger entries associated with the sale.
  if (invoice.customerPhone) {
    const customer = db.customers.find(
      (c) => c.shopId === shopId && c.phone === invoice.customerPhone
    );
    if (customer) {
      if (invoice.paymentMode === 'CREDIT') {
        customer.outstandingCreditLkr = Math.max(
          0,
          customer.outstandingCreditLkr - invoice.grandTotalLkr
        );
      }
      customer.visitCount = Math.max(0, customer.visitCount - 1);
      customer.totalSpendLkr = Math.max(
        0,
        customer.totalSpendLkr - invoice.grandTotalLkr
      );
      customer.updatedAt = now;
    }
  }

  recordAuditLog({
    shopId,
    actorId,
    actorName,
    actorRole,
    action: 'INVOICE_VOID',
    entityType: 'INVOICE',
    entityId: invoice.id,
    summary: `Voided invoice ${invoice.invoiceNumber}: ${invoice.grandTotalLkr} LKR (${reason})`,
    details: {
      invoiceNumber: invoice.invoiceNumber,
      grandTotalLkr: invoice.grandTotalLkr,
      reason,
      restoredStockCount: restoredStock.length,
    },
  });

  return {
    ok: true,
    data: {
      invoice: { ...invoice },
      restoredStock,
    },
  };
}

// ==========================================
// Daily Close / Z-Report
// ==========================================

export function returnPosInvoiceItems(
  shopId: string, id: string, actor: { userId: string; name: string; role: ShopRole },
  request: { preview?: boolean; requestId: string; reason: string; reference?: string;
    lines: Array<{ stockItemId: string; qty: number; restock: boolean }> }
): StoreMutationResult<{ invoice: PosInvoice; itemReturn: PosReturn }> {
  if (actor.role !== 'SHOP_OWNER') return { ok: false, status: 403, error: 'Only the shop owner can record refunds' };
  const db = getDb();
  const invoice = db.invoices.find((entry) => entry.shopId === shopId && entry.id === id);
  if (!invoice || invoice.voided) return { ok: false, status: 404, error: 'Active invoice not found' };
  const previous = invoice.returns?.find((entry) => entry.id === request.requestId);
  if (previous) {
    const same = previous.reason === request.reason && previous.reference === request.reference &&
      JSON.stringify(previous.lines.map(({ stockItemId, qty, restock }) => ({ stockItemId, qty, restock }))) === JSON.stringify(request.lines);
    return same ? { ok: true, data: { invoice, itemReturn: previous } } :
      { ok: false, status: 409, error: 'This request key was used for a different return' };
  }
  if (!request.preview && ['CARD', 'BANK_TRANSFER'].includes(invoice.paymentMode) && !request.reference) {
    return { ok: false, status: 400, error: 'Enter the completed refund reference for card or bank payments' };
  }
  if (new Set(request.lines.map((line) => line.stockItemId)).size !== request.lines.length) {
    return { ok: false, status: 400, error: 'Each returned item must appear once' };
  }
  const totalWeight = invoice.lines.reduce((sum, line) => sum + Math.max(0, line.lineTotalLkr - (line.discountLkr ?? 0)), 0);
  const allocate = (weight: number) => totalWeight > 0
    ? Number((BigInt(invoice.grandTotalLkr) * BigInt(weight)) / BigInt(totalWeight)) : 0;
  const lines: PosReturn['lines'] = [];
  const itemsToRestore: { stock: ShopStockItem; quantity: number }[] = [];
  for (const entry of request.lines) {
    const line = invoice.lines.find((item) => item.stockItemId === entry.stockItemId);
    const returned = invoice.returns?.flatMap((item) => item.lines)
      .filter((item) => item.stockItemId === entry.stockItemId).reduce((sum, item) => sum + item.qty, 0) ?? 0;
    if (!line || returned + entry.qty > line.qty) {
      return { ok: false, status: 409, error: 'Return quantity exceeds the remaining sold quantity' };
    }
    const before = invoice.lines.slice(0, invoice.lines.indexOf(line))
      .reduce((sum, item) => sum + Math.max(0, item.lineTotalLkr - (item.discountLkr ?? 0)), 0);
    const weight = Math.max(0, line.lineTotalLkr - (line.discountLkr ?? 0));
    const weighted = (qty: number) => before + Math.floor(weight * qty / line.qty);
    const refundLkr = allocate(weighted(returned + entry.qty)) - allocate(weighted(returned));
    if (entry.restock) {
      const stock = db.stockItems.find((item) => item.shopId === shopId && item.id === line.stockItemId);
      if (!stock || stock.stockQty + entry.qty > 100000) {
        return { ok: false, status: 409, error: 'The original stock record is unavailable for restoration' };
      }
      itemsToRestore.push({ stock, quantity: entry.qty });
    }
    lines.push({ ...entry, refundLkr });
  }
  const now = new Date().toISOString();
  const refundLkr = lines.reduce((sum, line) => sum + line.refundLkr, 0);
  const itemReturn: PosReturn = {
    id: request.requestId, createdAt: now, actorName: actor.name, reason: request.reason,
    refundMethod: invoice.paymentMode, reference: request.reference, lines, refundLkr,
  };
  if (request.preview) return { ok: true, data: { invoice, itemReturn } };
  for (const { stock, quantity } of itemsToRestore) {
    stock.stockQty += quantity;
    stock.syncStatus = computeSyncStatus(stock);
    stock.updatedAt = now;
  }
  const customer = invoice.customerPhone && db.customers.find((entry) => entry.shopId === shopId && entry.phone === invoice.customerPhone);
  if (customer) {
    customer.totalSpendLkr = Math.max(0, customer.totalSpendLkr - refundLkr);
    if (invoice.paymentMode === 'CREDIT') customer.outstandingCreditLkr = Math.max(0, customer.outstandingCreditLkr - refundLkr);
    customer.updatedAt = now;
  }
  (invoice.returns ??= []).push(itemReturn);
  recordAuditLog({ shopId, actorId: actor.userId, actorName: actor.name, actorRole: actor.role,
    action: 'POS_RETURN', entityType: 'INVOICE', entityId: id,
    summary: `Recorded LKR ${refundLkr} return for ${invoice.invoiceNumber}`,
    details: { returnId: itemReturn.id, refundLkr, restockedLines: itemsToRestore.length },
  });
  return { ok: true, data: { invoice, itemReturn } };
}

export function generateDailyZReport(
  shopId: string,
  targetDate?: string
): DailyZReport | null {
  const db = getDb();
  const shop = db.shops[shopId];
  if (!shop) return null;

  const reportDate = targetDate ?? getColomboDate();
  const dayInvoices = db.invoices.filter(
    (inv) => inv.shopId === shopId && getColomboDate(new Date(inv.createdAt)) === reportDate
  );

  const activeInvoices = dayInvoices.filter((inv) => !inv.voided);
  const voidedInvoices = dayInvoices.filter((inv) => inv.voided);

  const grossSalesLkr = activeInvoices.reduce((sum, inv) => sum + inv.subtotalLkr, 0);
  const totalDiscountsLkr = activeInvoices.reduce((sum, inv) => sum + inv.discountLkr, 0);
  const refunds = db.invoices.filter((invoice) => invoice.shopId === shopId)
    .flatMap((invoice) => invoice.returns ?? [])
    .filter((entry) => getColomboDate(new Date(entry.createdAt)) === reportDate);
  const refundsLkr = refunds.reduce((sum, entry) => sum + entry.refundLkr, 0);
  const refundByMethod = (method: PosInvoice['paymentMode']) =>
    refunds.filter((entry) => entry.refundMethod === method).reduce((sum, entry) => sum + entry.refundLkr, 0);
  const netSalesLkr = activeInvoices.reduce((sum, inv) => sum + inv.grandTotalLkr, 0) - refundsLkr;

  const paymentBreakdown = {
    cashLkr: activeInvoices
      .filter((inv) => inv.paymentMode === 'CASH')
      .reduce((sum, inv) => sum + inv.grandTotalLkr, 0) - refundByMethod('CASH'),
    cardLkr: activeInvoices
      .filter((inv) => inv.paymentMode === 'CARD')
      .reduce((sum, inv) => sum + inv.grandTotalLkr, 0) - refundByMethod('CARD'),
    bankTransferLkr: activeInvoices
      .filter((inv) => inv.paymentMode === 'BANK_TRANSFER')
      .reduce((sum, inv) => sum + inv.grandTotalLkr, 0) - refundByMethod('BANK_TRANSFER'),
    creditLkr: activeInvoices
      .filter((inv) => inv.paymentMode === 'CREDIT')
      .reduce((sum, inv) => sum + inv.grandTotalLkr, 0) - refundByMethod('CREDIT'),
  };

  const itemTotals = new Map<string, { sku: string; partName: string; qty: number; totalLkr: number }>();
  for (const inv of activeInvoices) {
    for (const line of inv.lines) {
      const existing = itemTotals.get(line.stockItemId) ?? {
        sku: line.sku,
        partName: line.partName,
        qty: 0,
        totalLkr: 0,
      };
      existing.qty += line.qty;
      existing.totalLkr += line.lineTotalLkr;
      itemTotals.set(line.stockItemId, existing);
    }
  }

  const topSellingItems = Array.from(itemTotals.values())
    .sort((a, b) => b.qty - a.qty)
    .slice(0, 5);

  return {
    shopId,
    shopName: shop.name,
    reportDate,
    generatedAt: new Date().toISOString(),
    grossSalesLkr,
    totalDiscountsLkr,
    netSalesLkr,
    refundsLkr,
    paymentBreakdown,
    invoiceCount: activeInvoices.length,
    voidedCount: voidedInvoices.length,
    voidedTotalLkr: voidedInvoices.reduce((sum, inv) => sum + inv.grandTotalLkr, 0),
    topSellingItems,
  };
}

// ==========================================
// Supplier Directory
// ==========================================

export function listShopSuppliers(shopId: string): SupplierRecord[] {
  return getDb()
    .suppliers.filter((s) => s.shopId === shopId)
    .map((s) => ({ ...s }));
}

export function createShopSupplier(
  shopId: string,
  input: {
    name: string;
    contactPerson?: string;
    phone?: string;
    email?: string;
    address?: string;
  },
  actorId = 'usr-owner',
  actorName = 'Shop Owner',
  actorRole: ShopRole = 'SHOP_OWNER'
): StoreMutationResult<SupplierRecord> {
  const db = getDb();
  const existing = db.suppliers.find(
    (s) => s.shopId === shopId && s.name.toLowerCase() === input.name.trim().toLowerCase()
  );
  if (existing) {
    return { ok: false, status: 409, error: 'A supplier with this name already exists' };
  }

  const supplier: SupplierRecord = {
    id: `sup-${shopId.toLowerCase()}-${Date.now()}`,
    shopId,
    name: input.name.trim(),
    contactPerson: input.contactPerson?.trim() || undefined,
    phone: input.phone?.trim() || undefined,
    email: input.email?.trim() || undefined,
    address: input.address?.trim() || undefined,
    createdAt: new Date().toISOString(),
  };

  db.suppliers.unshift(supplier);

  recordAuditLog({
    shopId,
    actorId,
    actorName,
    actorRole,
    action: 'SUPPLIER_CREATE',
    entityType: 'SUPPLIER',
    entityId: supplier.id,
    summary: `Registered supplier ${supplier.name}`,
    details: { name: supplier.name, phone: supplier.phone },
  });

  return { ok: true, data: supplier };
}

// ==========================================
// Bulk Stock CSV Import
// ==========================================

export function bulkImportStockItems(
  shopId: string,
  items: CreateStockInput[],
  actorRole: ShopRole,
  actorId = 'usr-owner',
  actorName = 'Shop Owner'
): StoreMutationResult<{ imported: number; updated: number; items: ShopStockItem[] }> {
  if (actorRole !== 'SHOP_OWNER') {
    return { ok: false, status: 403, error: 'Only Shop Owner can perform bulk CSV stock imports' };
  }

  const db = getDb();
  const quantities = new Map<string, number>();
  const barcodes = new Set<string>();
  for (const item of db.stockItems.filter((entry) => entry.shopId === shopId)) {
    quantities.set(item.sku.toLowerCase(), item.stockQty);
    barcodes.add(item.barcode);
  }

  for (const [index, item] of items.entries()) {
    const sku = item.sku.toLowerCase();
    const qty = quantities.get(sku);
    const row = index + 1;
    if (qty === undefined && barcodes.has(item.barcode)) {
      return { ok: false, status: 409, error: `Row ${row}: Barcode already exists` };
    }
    if ((qty ?? 0) + item.stockQty > 100_000) {
      return { ok: false, status: 400, error: `Row ${row}: Stock cannot exceed 100,000 units` };
    }
    if (item.counterRetailPriceLkr < item.shopBasePriceLkr && !item.allowBelowBase) {
      return { ok: false, status: 400, error: `Row ${row}: Retail price is below base price` };
    }
    quantities.set(sku, (qty ?? 0) + item.stockQty);
    if (qty === undefined) barcodes.add(item.barcode);
  }

  let imported = 0;
  let updated = 0;
  const processedItems: ShopStockItem[] = [];

  for (const itemInput of items) {
    const existing = db.stockItems.find(
      (s) => s.shopId === shopId && s.sku.toLowerCase() === itemInput.sku.toLowerCase()
    );

    if (existing) {
      existing.stockQty += itemInput.stockQty;
      existing.counterRetailPriceLkr = itemInput.counterRetailPriceLkr;
      existing.shopBasePriceLkr = itemInput.shopBasePriceLkr;
      existing.rackLocation = itemInput.rackLocation;
      existing.syncStatus = computeSyncStatus(existing);
      existing.updatedAt = new Date().toISOString();
      processedItems.push({ ...existing });
      updated++;
    } else {
      const res = createShopStockItem(shopId, itemInput, actorRole, actorId, actorName);
      if (!res.ok) return res;
      processedItems.push(res.data);
      imported++;
    }
  }

  recordAuditLog({
    shopId,
    actorId,
    actorName,
    actorRole,
    action: 'STOCK_CSV_IMPORT',
    entityType: 'STOCK',
    entityId: `import-${Date.now()}`,
    summary: `Bulk CSV Import: ${imported} parts created, ${updated} parts updated`,
    details: { imported, updated, total: items.length },
  });

  return { ok: true, data: { imported, updated, items: processedItems } };
}
