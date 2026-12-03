import { z } from 'zod';

const isoDatePattern = /^\d{4}-\d{2}-\d{2}$/;

// Sri Lankan phone number: 07XXXXXXXX, +947XXXXXXXX, 011XXXXXXX, +9411XXXXXXX
export const slPhoneRegex = /^(?:0|\+94|0094)?(?:[1-9]\d{8})$/;

// Sri Lankan vehicle registration: WP CAK-4821, CAB-1234, 19-4821, CP CAD-2020, etc.
export const slVehicleRegRegex =
  /^(?:(?:[A-Z]{2}\s*[-]?\s*)?[A-Z]{2,3}\s*[-]?\s*\d{4}|(?:[A-Z]{2}\s*[-]?\s*)?\d{2,3}\s*[-]?\s*\d{4})$/i;

export function isValidSlPhone(phone: string): boolean {
  const cleaned = phone.replace(/[\s-]/g, '');
  return slPhoneRegex.test(cleaned);
}

export function isValidSlVehicleReg(reg: string): boolean {
  const cleaned = reg.trim();
  return slVehicleRegRegex.test(cleaned);
}

export const partCategoryEnum = z.enum([
  'Engine Parts',
  'Brake Parts',
  'Filters',
  'Battery',
  'Suspension',
  'Lighting',
  'Tyres & Rims',
  'Accessories',
]);

export const printFormatEnum = z.enum(['THERMAL_80MM', 'A4_FORMAL']);

export const posPaymentModeEnum = z.enum([
  'CASH',
  'CARD',
  'BANK_TRANSFER',
  'CREDIT',
]);

export const stockAdjustmentReasonEnum = z.enum([
  'DAMAGE',
  'AUDIT_DISCREPANCY',
  'RETURN',
  'INTERNAL_USE',
  'OTHER',
]);

export const shopLoginSchema = z.object({
  email: z.string().trim().email('Enter a valid shop staff email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const createStockItemSchema = z
  .object({
    manufacturerPartNumber: z.string().trim().min(1).max(100).optional(),
    sku: z
      .string()
      .trim()
      .min(3, 'SKU must be at least 3 characters')
      .max(40, 'SKU is too long')
      .transform((val) => val.toUpperCase()),
    barcode: z
      .string()
      .trim()
      .min(4, 'Barcode must be at least 4 characters')
      .max(40, 'Barcode is too long'),
    name: z.string().trim().min(3, 'Part name is required').max(140),
    brand: z.string().trim().min(2, 'Brand is required').max(60),
    category: partCategoryEnum,
    rackLocation: z.string().trim().min(1, 'Rack location is required').max(30),
    vehicleFitmentSummary: z
      .string()
      .trim()
      .min(3, 'Vehicle fitment summary is required')
      .max(160),
    stockQty: z
      .number()
      .int('Stock quantity must be an integer')
      .min(0, 'Stock quantity cannot be negative')
      .max(100000, 'Stock quantity cannot exceed 100,000'),
    lowStockThreshold: z
      .number()
      .int('Reorder alert threshold must be an integer')
      .min(0, 'Reorder alert threshold cannot be negative')
      .max(5000, 'Threshold cannot exceed 5,000'),
    shopBasePriceLkr: z
      .number()
      .int('Shop base price must be an integer LKR')
      .min(1, 'Shop base price must be at least LKR 1')
      .max(50000000, 'Shop base price cannot exceed LKR 50,000,000'),
    counterRetailPriceLkr: z
      .number()
      .int('Counter retail price must be an integer LKR')
      .min(1, 'Counter retail price must be at least LKR 1')
      .max(50000000, 'Counter retail price cannot exceed LKR 50,000,000'),
    lastArrivalDate: z
      .string()
      .regex(isoDatePattern, 'Use YYYY-MM-DD format for arrival date'),
    expectedArrivalDate: z
      .string()
      .regex(isoDatePattern, 'Use YYYY-MM-DD format for expected arrival')
      .optional()
      .or(z.literal('')),
    incomingQty: z.number().int().min(0).max(50000).default(0),
    allowBelowBase: z.boolean().optional().default(false),
  })
  .refine(
    (data) => data.allowBelowBase || data.counterRetailPriceLkr >= data.shopBasePriceLkr,
    {
      message:
        'Counter retail price cannot be lower than shop base supply price without explicit confirmation',
      path: ['counterRetailPriceLkr'],
    }
  );

export const updateStockItemSchema = z
  .object({
    barcode: z.string().trim().min(1).max(60).optional(),
    expectedStockQty: z.number().int().nonnegative().optional(),
    rackLocation: z.string().trim().min(1).max(30).optional(),
    vehicleFitmentSummary: z.string().trim().min(3).max(160).optional(),
    stockQty: z
      .number()
      .int('Stock quantity must be an integer')
      .min(0)
      .max(100000)
      .optional(),
    lowStockThreshold: z
      .number()
      .int('Threshold must be an integer')
      .min(0)
      .max(5000)
      .optional(),
    shopBasePriceLkr: z
      .number()
      .int('Shop base price must be an integer LKR')
      .min(1)
      .max(50000000)
      .optional(),
    counterRetailPriceLkr: z
      .number()
      .int('Counter retail price must be an integer LKR')
      .min(1)
      .max(50000000)
      .optional(),
    lastArrivalDate: z.string().regex(isoDatePattern).optional(),
    expectedArrivalDate: z
      .string()
      .regex(isoDatePattern)
      .optional()
      .or(z.literal('')),
    incomingQty: z.number().int().min(0).max(50000).optional(),
    allowBelowBase: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const stockAdjustmentSchema = z.object({
  deltaQty: z
    .number()
    .int('Adjustment quantity must be an integer')
    .refine((n) => n !== 0, 'Adjustment quantity delta cannot be 0')
    .refine((n) => Math.abs(n) <= 10000, 'Adjustment delta cannot exceed 10,000'),
  reason: stockAdjustmentReasonEnum,
  notes: z.string().trim().max(250).optional(),
});

export const createArrivalSchema = z.object({
  stockItemId: z.string().trim().min(1, 'Select a spare part'),
  supplierName: z.string().trim().min(2, 'Supplier name is required').max(100),
  qty: z
    .number()
    .int('Batch quantity must be an integer')
    .min(1, 'Batch quantity must be at least 1')
    .max(50000, 'Batch quantity cannot exceed 50,000'),
  unitBasePriceLkr: z
    .number()
    .int('Unit base price must be an integer LKR')
    .min(1, 'Unit base price must be at least LKR 1')
    .max(50000000, 'Unit base price cannot exceed LKR 50,000,000'),
  arrivalDate: z
    .string()
    .regex(isoDatePattern, 'Use YYYY-MM-DD format for batch arrival date'),
  status: z.enum(['SCHEDULED', 'ARRIVED']),
  notes: z.string().trim().max(240).optional(),
  confirmPriceDiscrepancy: z.boolean().optional(),
});

export const updateArrivalStatusSchema = z
  .object({
    status: z.enum(['ARRIVED', 'CANCELLED']),
    arrivalDate: z.string().regex(isoDatePattern).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const posCheckoutLineSchema = z.object({
  stockItemId: z.string().trim().min(1),
  qty: z
    .number()
    .int('Line quantity must be an integer')
    .min(1, 'Line quantity must be at least 1')
    .max(1000, 'Cannot exceed 1,000 units in a single invoice line'),
  discountLkr: z
    .number()
    .int('Line discount must be an integer LKR')
    .min(0)
    .max(50000000)
    .optional()
    .default(0),
});

export const posCheckoutSchema = z
  .object({
    customerName: z
      .string()
      .trim()
      .min(1, 'Customer name or Walk-In label is required')
      .max(100),
    customerPhone: z
      .string()
      .trim()
      .optional()
      .refine(
        (val) => !val || isValidSlPhone(val),
        'Enter a valid Sri Lankan phone number (e.g., 0771234567 or +94771234567)'
      ),
    vehicleReg: z
      .string()
      .trim()
      .optional()
      .refine(
        (val) => !val || isValidSlVehicleReg(val),
        'Enter a valid Sri Lankan vehicle number (e.g., WP CAK-4821 or CAA-1234)'
      ),
    paymentMode: posPaymentModeEnum,
    discountLkr: z
      .number()
      .int('Discount must be an integer LKR')
      .min(0, 'Discount cannot be negative')
      .max(50000000, 'Discount cannot exceed LKR 50,000,000')
      .default(0),
    amountTenderedLkr: z
      .number()
      .int('Tendered amount must be an integer LKR')
      .min(0)
      .max(100000000)
      .optional(),
    printFormat: printFormatEnum.optional(),
    ownerPin: z.string().trim().optional(),
    lines: z
      .array(posCheckoutLineSchema)
      .min(1, 'Add at least one spare part to generate an invoice'),
  })
  .refine(
    (data) => {
      if (data.paymentMode !== 'CREDIT') return true;
      const isWalkIn =
        !data.customerName ||
        data.customerName.trim().toLowerCase() === 'walk-in customer';
      const hasPhone = Boolean(data.customerPhone && data.customerPhone.trim());
      return !isWalkIn && hasPhone;
    },
    {
      message:
        'CREDIT payment requires a named registered customer and a valid contact phone number',
      path: ['paymentMode'],
    }
  );

export const updateOnlineSubOrderSchema = z
  .object({
    status: z.enum(['PACKING', 'READY_FOR_COURIER', 'HANDED_OVER']),
    waybillCode: z.string().trim().min(3).max(60).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const updateShopSettingsSchema = z
  .object({
    phone: z
      .string()
      .trim()
      .optional()
      .refine(
        (val) => !val || isValidSlPhone(val),
        'Enter a valid Sri Lankan phone number (e.g., 0112684410 or +94112684410)'
      ),
    address: z.string().trim().min(4).max(160).optional(),
    city: z.string().trim().min(2).max(60).optional(),
    defaultPrintFormat: printFormatEnum.optional(),
    onlineSafetyBufferQty: z
      .number()
      .int('Buffer must be an integer')
      .min(0)
      .max(50)
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const createCustomerSchema = z.object({
  name: z.string().trim().min(2, 'Customer or Garage name is required').max(100),
  phone: z
    .string()
    .trim()
    .min(9, 'Enter a valid mobile phone number')
    .refine(isValidSlPhone, 'Enter a valid Sri Lankan mobile phone number (e.g., 0771234567)'),
  vehicleRegs: z
    .array(
      z
        .string()
        .trim()
        .refine(isValidSlVehicleReg, 'Invalid vehicle registration format (e.g., WP CAK-4821)')
    )
    .optional()
    .default([]),
  email: z
    .string()
    .trim()
    .email('Invalid email address')
    .optional()
    .or(z.literal('')),
  address: z.string().trim().max(160).optional(),
  notes: z.string().trim().max(250).optional(),
  outstandingCreditLkr: z
    .number()
    .int()
    .min(0)
    .max(50000000)
    .optional()
    .default(0),
});

export const updateCustomerSchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),
    phone: z
      .string()
      .trim()
      .refine(isValidSlPhone, 'Invalid Sri Lankan phone number')
      .optional(),
    vehicleRegs: z
      .array(
        z.string().trim().refine(isValidSlVehicleReg, 'Invalid vehicle reg format')
      )
      .optional(),
    email: z
      .string()
      .trim()
      .email('Invalid email')
      .optional()
      .or(z.literal('')),
    address: z.string().trim().max(160).optional(),
    notes: z.string().trim().max(250).optional(),
    outstandingCreditLkr: z.number().int().min(0).max(50000000).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const voidInvoiceSchema = z.object({
  reason: z.string().trim().min(4, 'Reason for void/return must be at least 4 characters').max(200),
  restoreStock: z.boolean().optional().default(false),
});

export const parkBillSchema = z.object({
  label: z.string().trim().min(1, 'Label or note is required').max(60),
  customerName: z.string().trim().min(1).max(100).default('Walk-In Customer'),
  customerPhone: z.string().trim().optional(),
  vehicleReg: z.string().trim().optional(),
  paymentMode: posPaymentModeEnum.default('CASH'),
  discountLkr: z.number().int().min(0).default(0),
  lines: z
    .array(
      z.object({
        stockItemId: z.string().trim().min(1),
        qty: z.number().int().min(1).max(1000),
        unitPriceLkr: z.number().int().min(0),
        discountLkr: z.number().int().min(0).optional(),
      })
    )
    .min(1, 'Cannot park an empty bill'),
});

export const createSupplierSchema = z.object({
  name: z.string().trim().min(2, 'Supplier name is required').max(100),
  contactPerson: z.string().trim().max(60).optional(),
  phone: z
    .string()
    .trim()
    .optional()
    .refine((v) => !v || isValidSlPhone(v), 'Invalid phone format'),
  email: z
    .string()
    .trim()
    .email('Invalid email')
    .optional()
    .or(z.literal('')),
  address: z.string().trim().max(160).optional(),
});

export const posReturnSchema = z.object({
  preview: z.boolean().optional(),
  requestId: z.string().uuid(),
  reason: z.string().trim().min(5).max(300),
  reference: z.string().trim().min(3).max(100).optional(),
  lines: z.array(z.object({
    stockItemId: z.string().min(1).max(150),
    qty: z.number().int().min(1).max(1000),
    restock: z.boolean().default(false),
  })).min(1).max(100),
});
