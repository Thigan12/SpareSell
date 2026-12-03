export type DeliveryZoneCode =
  | 'METRO_COLOMBO'
  | 'WESTERN_SUBURB'
  | 'REGIONAL_HUB'
  | 'OUTSTATION';

export interface DistrictDeliveryZone {
  district: string;
  zone: DeliveryZoneCode;
  zoneLabel: string;
  feeLkr: number;
  additionalParcelFeeLkr: number;
  minBusinessDays: number;
  maxBusinessDays: number;
  codSupported: boolean;
}

export interface DistrictDeliveryQuote extends DistrictDeliveryZone {
  parcelCount: number;
  totalDeliveryFeeLkr: number;
  estimatedMinDate: string;
  estimatedMaxDate: string;
  etaLabel: string;
}

export const ADDITIONAL_PARCEL_FEE_LKR = 250;

export const DISTRICT_DELIVERY_ZONES: readonly DistrictDeliveryZone[] = [
  {
    district: 'Colombo',
    zone: 'METRO_COLOMBO',
    zoneLabel: 'Colombo Metro',
    feeLkr: 450,
    additionalParcelFeeLkr: ADDITIONAL_PARCEL_FEE_LKR,
    minBusinessDays: 1,
    maxBusinessDays: 2,
    codSupported: true,
  },
  {
    district: 'Gampaha',
    zone: 'WESTERN_SUBURB',
    zoneLabel: 'Western Suburbs',
    feeLkr: 550,
    additionalParcelFeeLkr: ADDITIONAL_PARCEL_FEE_LKR,
    minBusinessDays: 1,
    maxBusinessDays: 2,
    codSupported: true,
  },
  {
    district: 'Kalutara',
    zone: 'WESTERN_SUBURB',
    zoneLabel: 'Western Suburbs',
    feeLkr: 550,
    additionalParcelFeeLkr: ADDITIONAL_PARCEL_FEE_LKR,
    minBusinessDays: 1,
    maxBusinessDays: 3,
    codSupported: true,
  },
  {
    district: 'Negombo',
    zone: 'WESTERN_SUBURB',
    zoneLabel: 'Western Suburbs',
    feeLkr: 550,
    additionalParcelFeeLkr: ADDITIONAL_PARCEL_FEE_LKR,
    minBusinessDays: 1,
    maxBusinessDays: 2,
    codSupported: true,
  },
  {
    district: 'Kandy',
    zone: 'REGIONAL_HUB',
    zoneLabel: 'Regional City',
    feeLkr: 750,
    additionalParcelFeeLkr: ADDITIONAL_PARCEL_FEE_LKR,
    minBusinessDays: 2,
    maxBusinessDays: 3,
    codSupported: true,
  },
  {
    district: 'Galle',
    zone: 'REGIONAL_HUB',
    zoneLabel: 'Regional City',
    feeLkr: 750,
    additionalParcelFeeLkr: ADDITIONAL_PARCEL_FEE_LKR,
    minBusinessDays: 2,
    maxBusinessDays: 3,
    codSupported: true,
  },
  {
    district: 'Matara',
    zone: 'REGIONAL_HUB',
    zoneLabel: 'Regional City',
    feeLkr: 750,
    additionalParcelFeeLkr: ADDITIONAL_PARCEL_FEE_LKR,
    minBusinessDays: 2,
    maxBusinessDays: 4,
    codSupported: true,
  },
  {
    district: 'Kurunegala',
    zone: 'REGIONAL_HUB',
    zoneLabel: 'Regional City',
    feeLkr: 750,
    additionalParcelFeeLkr: ADDITIONAL_PARCEL_FEE_LKR,
    minBusinessDays: 2,
    maxBusinessDays: 3,
    codSupported: true,
  },
  {
    district: 'Ratnapura',
    zone: 'REGIONAL_HUB',
    zoneLabel: 'Regional City',
    feeLkr: 750,
    additionalParcelFeeLkr: ADDITIONAL_PARCEL_FEE_LKR,
    minBusinessDays: 2,
    maxBusinessDays: 4,
    codSupported: true,
  },
  {
    district: 'Anuradhapura',
    zone: 'OUTSTATION',
    zoneLabel: 'Islandwide Outstation',
    feeLkr: 950,
    additionalParcelFeeLkr: ADDITIONAL_PARCEL_FEE_LKR,
    minBusinessDays: 3,
    maxBusinessDays: 5,
    codSupported: true,
  },
  {
    district: 'Jaffna',
    zone: 'OUTSTATION',
    zoneLabel: 'Islandwide Outstation',
    feeLkr: 950,
    additionalParcelFeeLkr: ADDITIONAL_PARCEL_FEE_LKR,
    minBusinessDays: 3,
    maxBusinessDays: 5,
    codSupported: true,
  },
  {
    district: 'Kilinochchi',
    zone: 'OUTSTATION',
    zoneLabel: 'Islandwide Outstation',
    feeLkr: 950,
    additionalParcelFeeLkr: ADDITIONAL_PARCEL_FEE_LKR,
    minBusinessDays: 3,
    maxBusinessDays: 5,
    codSupported: true,
  },
  {
    district: 'Batticaloa',
    zone: 'OUTSTATION',
    zoneLabel: 'Islandwide Outstation',
    feeLkr: 950,
    additionalParcelFeeLkr: ADDITIONAL_PARCEL_FEE_LKR,
    minBusinessDays: 3,
    maxBusinessDays: 5,
    codSupported: true,
  },
] as const;

export const SUPPORTED_DISTRICTS: readonly string[] = DISTRICT_DELIVERY_ZONES.map(
  (zone) => zone.district
);

function addBusinessDays(start: Date, businessDays: number): Date {
  const result = new Date(
    Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate())
  );
  let remaining = Math.max(0, businessDays);
  while (remaining > 0) {
    result.setUTCDate(result.getUTCDate() + 1);
    const day = result.getUTCDay();
    if (day !== 0 && day !== 6) {
      remaining -= 1;
    }
  }
  return result;
}

function formatShortDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export function getDistrictDeliveryQuote(
  district: string,
  parcelCount = 1,
  fromDate: Date = new Date()
): DistrictDeliveryQuote | null {
  const normalized = district.trim().toLowerCase();
  const zone = DISTRICT_DELIVERY_ZONES.find(
    (entry) => entry.district.toLowerCase() === normalized
  );
  if (!zone) return null;

  const safeParcels = Math.max(1, Math.floor(parcelCount));
  const totalDeliveryFeeLkr =
    zone.feeLkr + Math.max(0, safeParcels - 1) * zone.additionalParcelFeeLkr;

  const minDate = addBusinessDays(fromDate, zone.minBusinessDays);
  const maxDate = addBusinessDays(fromDate, zone.maxBusinessDays);
  const estimatedMinDate = minDate.toISOString().slice(0, 10);
  const estimatedMaxDate = maxDate.toISOString().slice(0, 10);
  const etaLabel = `${zone.minBusinessDays}–${zone.maxBusinessDays} business days (${formatShortDate(
    minDate
  )} – ${formatShortDate(maxDate)})`;

  return {
    ...zone,
    parcelCount: safeParcels,
    totalDeliveryFeeLkr,
    estimatedMinDate,
    estimatedMaxDate,
    etaLabel,
  };
}

export function getParcelNextStep(
  subStatus: string,
  paymentStatus: string,
  paymentMethod: string
): string {
  if (subStatus === 'CANCELLED' || paymentStatus === 'CANCELLED') {
    return 'Cancelled — stock reservation released.';
  }
  if (paymentStatus === 'SLIP_REJECTED') {
    return 'Bank slip rejected — upload a valid replacement slip to continue.';
  }
  if (
    paymentMethod === 'BANK_SLIP' ||
    paymentMethod === 'BANK_TRANSFER'
  ) {
    if (paymentStatus === 'AWAITING_SLIP_VERIFICATION') {
      return 'Awaiting finance verification of your bank slip before shop packing begins.';
    }
  }
  if (paymentStatus === 'COD_PENDING_CONFIRMATION') {
    return 'Awaiting COD confirmation within 48 hours before partner shop packing.';
  }

  switch (subStatus) {
    case 'PENDING_APPROVAL':
      return 'Order confirmed and queuing at partner shop counter.';
    case 'ROUTED_TO_SHOP':
      return 'Assigned to partner shop — preparing for picking.';
    case 'PACKING':
      return 'Partner shop is picking and packing your parts.';
    case 'READY_FOR_COURIER':
      return 'Packed and awaiting courier pickup from the shop.';
    case 'CROSS_DOCK_TRANSIT':
      return 'In transit to SpareSell Central Hub for consolidation.';
    case 'AT_CENTRAL_HUB':
      return 'Arrived at SpareSell Central Hub — preparing final dispatch.';
    case 'DISPATCHED':
      return 'Handed over to courier — out for delivery to your district.';
    case 'DELIVERED':
      return 'Delivered. 7-day return & fitment guarantee window active.';
    default:
      return 'Processing parcel fulfillment.';
  }
}
