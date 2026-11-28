import * as React from 'react';
import { requireRole } from '@/server/auth/session';
import { warehouseService } from '@/server/services/warehouse-service';
import { WarehouseConsoleClient } from '@/components/warehouse/warehouse-console-client';

export default async function WarehousePage() {
  await requireRole(['SUPER_ADMIN', 'WAREHOUSE_DISPATCHER']);

  const inventory = warehouseService.getAllInventory();
  const batches = warehouseService.getAllBatches();
  const summary = warehouseService.getWarehouseSummary();

  return (
    <WarehouseConsoleClient
      initialInventory={inventory}
      initialBatches={batches}
      initialSummary={summary}
    />
  );
}
