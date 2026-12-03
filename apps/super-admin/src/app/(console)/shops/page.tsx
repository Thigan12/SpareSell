import * as React from 'react';
import { requireRole } from '@/server/auth/session';
import { getLiveSettlements } from '@/server/services/settlement-service';
import { ShopsSettlementsClient } from '@/components/shops/shops-settlements-client';

export default async function ShopsPage() {
  const user = await requireRole([
    'SUPER_ADMIN',
    'CATALOG_CURATOR',
    'FINANCE_AUDITOR',
  ]);

  const { settlements, summary } = await getLiveSettlements();

  return (
    <ShopsSettlementsClient
      initialSettlements={settlements}
      initialSummary={summary}
      currentUserRole={user.role}
    />
  );
}
