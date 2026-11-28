import * as React from 'react';
import { requireRole } from '@/server/auth/session';
import { catalogStore } from '@/server/services/catalog-store';
import { CatalogManagerClient } from '@/components/catalog/catalog-manager-client';

export default async function CatalogPage() {
  await requireRole(['SUPER_ADMIN', 'CATALOG_CURATOR']);

  const products = catalogStore.getAllProducts();
  const rawFeed = catalogStore.getRawFeed();

  return (
    <CatalogManagerClient
      initialProducts={products}
      initialRawFeed={rawFeed}
    />
  );
}
