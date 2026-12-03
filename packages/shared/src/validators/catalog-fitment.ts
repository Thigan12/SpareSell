import { z } from 'zod';

const field = z.string().trim().min(1).max(100);
const year = z.number().int().min(1900).max(2100);
export const fitmentRuleSchema = z.object({
  make: field, model: field, engineCode: field,
  fromYear: year, toYear: year,
  chassisCode: field.optional(),
  source: z.string().trim().min(3).max(300),
  result: z.enum(['FITS', 'DOES_NOT_FIT']),
}).refine((rule) => rule.fromYear <= rule.toYear, { message: 'Fitment end year must follow the start year' });

export const fitmentRulesSchema = z.array(fitmentRuleSchema).max(100);
export type FitmentRule = z.infer<typeof fitmentRuleSchema>;
export type PublicFitmentRule = Omit<FitmentRule, 'source'>;

export const partDetailsSchema = z.object({
  type: z.enum(['SPARK_PLUG', 'BRAKE_PAD', 'BATTERY', 'OTHER']),
  packQuantity: z.number().int().min(1).max(1000),
  warranty: z.string().trim().max(300).optional(),
  oeReferences: z.array(field).max(30),
});
export type PartDetails = z.infer<typeof partDetailsSchema>;

export const partSpecificationFields = {
  SPARK_PLUG: ['Thread diameter (mm)', 'Thread reach (mm)', 'Seat type', 'Heat range', 'Gap (mm)', 'Electrode material'],
  BRAKE_PAD: ['Axle position', 'Pad shape or caliper type', 'Width (mm)', 'Height (mm)', 'Thickness (mm)'],
  BATTERY: ['Length (mm)', 'Width (mm)', 'Height (mm)', 'Terminal layout', 'Voltage (V)', 'Capacity (Ah)'],
  OTHER: [],
} satisfies Record<PartDetails['type'], string[]>;

const specificationSchema = z.object({ label: field, value: z.string().trim().min(1).max(300) });
const catalogAttributes = z.object({
  specifications: z.array(specificationSchema).max(100),
  fitmentRules: fitmentRulesSchema.optional(),
  partDetails: partDetailsSchema.optional(),
});

export function readCatalogAttributes(value: unknown) {
  const parsed = catalogAttributes.safeParse(Array.isArray(value) ? { specifications: value } : value);
  return parsed.success ? parsed.data : { specifications: [], fitmentRules: undefined, partDetails: undefined };
}

export const normalizePartNumber = (value: string) => value.toUpperCase().replace(/[^A-Z0-9]/g, '');

export function missingPartSpecifications(details: PartDetails | undefined, specs: Array<{ label: string; value: string }>) {
  return (details ? partSpecificationFields[details.type] : []).filter((field) =>
    !specs.some((spec) => spec.label.trim().toLowerCase() === field.toLowerCase() && spec.value.trim()));
}

export const fitmentSelectionSchema = z.object({
  make: field, model: field, year, engineCode: field, chassisCode: field.optional(),
});
export type FitmentSelection = z.infer<typeof fitmentSelectionSchema>;

export function encodeVehicleSelection(selection: FitmentSelection) {
  return JSON.stringify(selection);
}

export function readVehicleSelection(value: string): FitmentSelection | undefined {
  try {
    const parsed = fitmentSelectionSchema.safeParse(JSON.parse(value));
    return parsed.success ? parsed.data : undefined;
  } catch {
    return undefined;
  }
}

export function vehicleSelectionLabel(value: string) {
  const selection = readVehicleSelection(value);
  return selection ? `${selection.make} ${selection.model} ${selection.year} · ${selection.engineCode}` : value;
}

export function checkPartFitment(rules: PublicFitmentRule[] | undefined, vehicle: FitmentSelection | undefined) {
  if (!vehicle || !rules?.length) return 'UNKNOWN';
  const normalized = (value: string) => value.trim().toLowerCase();
  const candidates = rules.filter((rule) => normalized(rule.make) === normalized(vehicle.make) &&
    normalized(rule.model) === normalized(vehicle.model) && vehicle.year >= rule.fromYear && vehicle.year <= rule.toYear &&
    normalizePartNumber(rule.engineCode) === normalizePartNumber(vehicle.engineCode));
  const exact = candidates.filter((rule) => !rule.chassisCode || (vehicle.chassisCode &&
    normalizePartNumber(rule.chassisCode) === normalizePartNumber(vehicle.chassisCode)));
  if (exact.some((rule) => rule.result === 'DOES_NOT_FIT')) return 'DOES_NOT_FIT';
  if (!vehicle.chassisCode && candidates.some((rule) => rule.chassisCode && rule.result === 'DOES_NOT_FIT')) return 'UNKNOWN';
  return exact.some((rule) => rule.result === 'FITS') ? 'FITS' : 'UNKNOWN';
}
