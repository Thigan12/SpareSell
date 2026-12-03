import { listLiveProducts } from '@/server/services/live-catalog';
import * as React from 'react';
import { requireRole } from '@/server/auth/session';
import { listLiveFeed } from '@/server/services/live-curation';
import { CatalogManagerClient } from '@/components/catalog/catalog-manager-client';

export default async function CatalogPage() {
  await requireRole(['SUPER_ADMIN', 'CATALOG_CURATOR']);

  const products = await listLiveProducts();
  const rawFeed = await listLiveFeed();

  return (
    <CatalogManagerClient
      initialProducts={products}
      initialRawFeed={rawFeed}
    />
  );
}
