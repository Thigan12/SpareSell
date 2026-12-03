import { z } from 'zod';

export const ALLOWED_SLIP_MIME_TYPES = [
  'image/webp',
  'image/png',
  'image/jpeg',
  'application/pdf',
] as const;

export const MAX_BANK_SLIP_BYTES = 5 * 1024 * 1024; // 5 MB
export const COD_MAX_ORDER_LKR = 50_000;

const SL_PHONE_REGEX = /^(?:\+94|0)?7[0-9]{8}$/;

export function normalizeSlPhone(value: string): string {
  return value.replace(/[\s-]/g, '');
}

export const checkoutFormSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Enter your full name for delivery'),
    phone: z
      .string()
      .trim()
      .transform(normalizeSlPhone)
      .refine((v) => SL_PHONE_REGEX.test(v), 'Enter a valid Sri Lankan mobile (e.g., 077 123 4567)'),
    email: z.string().trim().email('Enter a valid email address').optional().or(z.literal('')),
    district: z.string().trim().min(2, 'Select a delivery district'),
    address: z.string().trim().min(8, 'Enter your complete street delivery address'),
    paymentMethod: z.enum(['BANK_SLIP', 'COD']),
    bankReference: z.string().trim().optional(),
    slipFileName: z.string().trim().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.paymentMethod === 'BANK_SLIP') {
      if (!data.bankReference || data.bankReference.length < 4) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['bankReference'],
          message: 'Enter your Bank Transfer Reference / Transaction ID (min 4 chars)',
        });
      }
      if (!data.slipFileName) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['slipFileName'],
          message: 'Upload your bank transfer slip (WebP, PNG, JPG, or PDF)',
        });
      }
    }
  });

export type CheckoutFormValues = z.infer<typeof checkoutFormSchema>;

export function validateBankSlipFile(file: {
  name: string;
  type: string;
  size: number;
}): { ok: true } | { ok: false; error: string } {
  if (!ALLOWED_SLIP_MIME_TYPES.includes(file.type as (typeof ALLOWED_SLIP_MIME_TYPES)[number])) {
    return {
      ok: false,
      error: 'Only WebP, PNG, JPG images or PDF bank receipts are permitted.',
    };
  }
  if (file.size <= 0 || file.size > MAX_BANK_SLIP_BYTES) {
    return {
      ok: false,
      error: 'Bank slip file must be smaller than 5 MB.',
    };
  }
  return { ok: true };
}

export const garageVehicleSchema = z.object({
  regNo: z.string().trim().min(4, 'Enter vehicle registration (e.g., WP CAB-4821)'),
  make: z.string().trim().min(2, 'Enter vehicle make (e.g., Toyota)'),
  model: z.string().trim().min(1, 'Enter vehicle model (e.g., Corolla)'),
  year: z
    .string()
    .trim()
    .regex(/^(19[8-9][0-9]|20[0-3][0-9])$/, 'Enter a valid year (1980–2039)'),
  chassis: z.string().trim().min(4, 'Enter chassis / frame code (e.g., NZE161-7094821)'),
});

export type GarageVehicleInput = z.infer<typeof garageVehicleSchema>;

export const supportCategories = [
  'Cancellation request', 'Return request', 'Exchange request', 'Refund request',
  'Bank slip question', 'Delivery issue', 'Wrong or damaged part', 'Warranty claim', 'Fitment question',
] as const;

export const supportTicketSchema = z.object({
  orderNumber: z.string().trim().max(100).optional(),
  orderKey: z.string().uuid().optional(),
  orderItemId: z.string().min(1).max(100).optional(),
  customerEmail: z.string().trim().email('Enter a valid email address').optional().or(z.literal('')),
  category: z.enum(supportCategories),
  description: z.string().trim().min(10, 'Describe your request using at least 10 characters').max(2000),
}).superRefine((data, ctx) => {
  if (data.category !== 'Fitment question' && !data.orderNumber) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['orderNumber'], message: 'Open My Orders on the device used at checkout and select the order.' });
  }
  if (data.orderItemId && !data.orderNumber) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['orderItemId'], message: 'Select an item from your order.' });
  }
});

export const supportReplySchema = z.string().trim().min(2).max(2000);
export const supportStatusSchema = z.enum(['OPEN', 'IN_REVIEW', 'WAITING_FOR_CUSTOMER', 'RESOLVED']);

export const customerLoginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const customerRegisterSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter your full name'),
  phone: z
    .string()
    .trim()
    .transform(normalizeSlPhone)
    .refine((v) => SL_PHONE_REGEX.test(v), 'Enter a valid Sri Lankan mobile (e.g., 077 123 4567)'),
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().regex(/^[0-9a-f]{64}$/, 'Invalid or expired reset link'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Enter your current password'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters'),
});

export const savedAddressSchema = z.object({
  id: z.string().min(1).max(64),
  label: z.string().trim().min(1, 'Enter an address label (e.g., Home, Garage)').max(40),
  recipientName: z.string().trim().min(2, 'Enter recipient name').max(150),
  phone: z
    .string()
    .trim()
    .transform(normalizeSlPhone)
    .refine((v) => SL_PHONE_REGEX.test(v), 'Enter a valid Sri Lankan mobile (e.g., 077 123 4567)'),
  district: z.string().trim().min(2, 'Select a delivery district').max(60),
  address: z.string().trim().min(8, 'Enter complete street address').max(500),
  postalCode: z.string().trim().max(20).optional(),
  isDefault: z.boolean().default(false),
});

export const accountProfileSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter your full name').max(150).optional(),
  phone: z
    .string()
    .trim()
    .transform(normalizeSlPhone)
    .refine((v) => SL_PHONE_REGEX.test(v), 'Enter a valid Sri Lankan mobile (e.g., 077 123 4567)')
    .optional(),
  savedAddresses: z.array(savedAddressSchema).max(10).optional(),
});

export const slipReplacementSchema = z.object({
  orderNumber: z.string().trim().min(4).max(100),
  trackingKey: z.string().uuid().optional(),
  bankReference: z.string().trim().min(4, 'Enter your Bank Transfer Reference / Transaction ID (min 4 chars)').max(100),
  slipFileName: z.string().trim().min(1, 'Upload your replacement bank slip').max(255),
});

export const merchantApplySchema = z.object({
  shopName: z.string().trim().min(3, 'Enter your shop / business name'),
  city: z.string().trim().min(2, 'Select your city'),
  ownerEmail: z.string().trim().email('Enter a valid owner email'),
  brNumber: z.string().trim().min(4, 'Enter your Business Registration (BR) number'),
});
