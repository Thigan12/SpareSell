'use client';

import { checkPartFitment, readVehicleSelection, type MarketplaceProduct } from '@sparesell/shared';
import { Badge } from '@sparesell/ui';
import { useMarketplace } from '@/components/cart/marketplace-context';

export function FitmentStatus({ product }: { product: MarketplaceProduct }) {
  const { activeVehicleFilter } = useMarketplace();
  const selection = readVehicleSelection(activeVehicleFilter);
  if (!selection) return <a href="/compatibility" className="text-xs underline">Check fitment for your vehicle</a>;
  const result = checkPartFitment(product.fitmentRules, selection);
  if (result === 'FITS') return <Badge variant="verified">Confirmed for your vehicle</Badge>;
  if (result === 'DOES_NOT_FIT') return <Badge variant="red">Doesn’t fit your vehicle</Badge>;
  return <Badge variant="lightBlue">Fitment unconfirmed</Badge>;
}
