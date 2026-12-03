import { listLiveProducts } from '@/server/services/live-catalog';
import * as React from 'react';
import { requireRole } from '@/server/auth/session';
import { catalogStore } from '@/server/services/catalog-store';
import { marginService } from '@/server/services/margin-service';
import { PricingDiscountsClient } from '@/components/pricing/pricing-discounts-client';

interface PricingPageProps {
  searchParams?: Promise<{
    highlight?: string;
    tab?: 'matrix' | 'watchdog';
  }>;
}

export default async function PricingDiscountsPage({
  searchParams,
}: PricingPageProps) {
  await requireRole(['SUPER_ADMIN', 'CATALOG_CURATOR']);

  const params = searchParams ? await searchParams : {};
  const products = await listLiveProducts();
  const alerts = marginService.getAlerts();
  const summary = marginService.getSummary();

  return (
    <PricingDiscountsClient
      initialProducts={products}
      initialAlerts={alerts}
      initialSummary={summary}
      highlightId={params.highlight}
      initialTab={params.tab}
    />
  );
}
