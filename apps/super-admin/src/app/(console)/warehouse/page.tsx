import { listLiveBatches } from '@/server/services/live-dispatch';
import * as React from 'react';
import { requireRole } from '@/server/auth/session';
import { getLiveWarehouseInventory } from '@/server/services/live-warehouse';
import { WarehouseConsoleClient } from '@/components/warehouse/warehouse-console-client';

export default async function WarehousePage() {
  await requireRole(['SUPER_ADMIN', 'WAREHOUSE_DISPATCHER']);

  const [{ inventory, summary }, batches] = await Promise.all([getLiveWarehouseInventory(), listLiveBatches()]);

  return (
    <WarehouseConsoleClient
      initialInventory={inventory}
      initialBatches={batches}
      initialSummary={summary}
    />
  );
}
