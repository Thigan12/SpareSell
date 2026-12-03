import { CompatibilityClient } from '@/components/vehicle/compatibility-client';
import { getMarketplaceCatalog } from '@/server/catalog';

export const dynamic = 'force-dynamic';

export default async function CompatibilityPage() {
  return <CompatibilityClient products={await getMarketplaceCatalog()} />;
}
