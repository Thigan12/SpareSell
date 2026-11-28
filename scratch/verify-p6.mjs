import { spawn } from 'node:child_process';

const port = 3156;
const base = `http://127.0.0.1:${port}`;

process.env.SPARESELL_SUPER_ADMIN_SECRET =
  'sparesell-super-admin-prod-secret-2026-minimum-32-chars-long';

const server = spawn('npx', ['next', 'start', '-p', String(port)], {
  cwd: 'apps/super-admin',
  env: process.env,
  shell: true,
  stdio: 'ignore',
});

function cleanup() {
  try {
    server.kill();
  } catch {}
}

process.on('exit', cleanup);
process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);

async function waitReady() {
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(`${base}/login`);
      if (res.status === 200) return true;
    } catch {
      await new Promise((r) => setTimeout(r, 400));
    }
  }
  return false;
}

console.log(`[1/4] Starting Next.js Super Admin production server on port ${port}`);
const isReady = await waitReady();
if (!isReady) {
  cleanup();
  console.error('Server failed to start within timeout.');
  process.exit(1);
}

const rows = [];
function T(name, ideal, actual) {
  const verdict = actual === ideal ? 'OK ' : 'GAP';
  const idealStr = String(ideal);
  const actualStr = String(actual);
  rows.push(
    `${verdict} | ${name.padEnd(62)} | ideal ${idealStr.padEnd(12)} | actual ${actualStr}`
  );
  if (actual !== ideal) {
    throw new Error(`Assertion failed: ${name}. Expected ${idealStr}, got ${actualStr}`);
  }
}

try {
  async function loginAs(email, password) {
    const res = await fetch(`${base}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const setCookie = res.headers.get('set-cookie') || '';
    const match = setCookie.match(/sparesell_admin_session=[^;]+/);
    const cookie = match ? match[0] : '';
    return { status: res.status, cookie };
  }

  // 1. Logins
  const warehouse = await loginAs('warehouse@sparesell.lk', 'Warehouse1@2026');
  T('WAREHOUSE_DISPATCHER login (Rohan Bandara)', 200, warehouse.status);

  const curator = await loginAs('catalog@sparesell.lk', 'Curator1@2026');
  T('CATALOG_CURATOR login (Dilshan Silva)', 200, curator.status);

  const admin = await loginAs('admin@sparesell.lk', 'SuperAdmin1@2026');
  T('SUPER_ADMIN login (Anura Jayasinghe)', 200, admin.status);

  // 2. UI RBAC Access
  const warehousePageRes = await fetch(`${base}/warehouse`, {
    headers: { Cookie: warehouse.cookie },
    redirect: 'manual',
  });
  T('warehouse dispatcher access to /warehouse (200)', 200, warehousePageRes.status);

  const curatorWarehouseRes = await fetch(`${base}/warehouse`, {
    headers: { Cookie: curator.cookie },
    redirect: 'manual',
  });
  T('catalog curator forbidden from /warehouse (307 redirect)', 307, curatorWarehouseRes.status);

  const ordersPageRes = await fetch(`${base}/orders`, {
    headers: { Cookie: warehouse.cookie },
    redirect: 'manual',
  });
  T('warehouse dispatcher access to /orders (200)', 200, ordersPageRes.status);

  // 3. Multi-Merchant Order Splitting API
  const ordersRes = await fetch(`${base}/api/v1/orders`, {
    headers: { Cookie: warehouse.cookie },
  });
  T('GET /api/v1/orders returns 200', 200, ordersRes.status);
  const ordersData = await ordersRes.json();
  const crossDockOrder = ordersData.orders.find((o) => o.id === 'ord-8891');
  T('found multi-merchant order ord-8891', true, !!crossDockOrder);
  T('ord-8891 isCrossDockConsolidation is true', true, crossDockOrder.isCrossDockConsolidation);
  T('ord-8891 decomposed into 2 partner sub-orders', 2, crossDockOrder.subOrders.length);
  T('sub-order 1 routed to Colombo Genuine Motors', 'Colombo Genuine Motors', crossDockOrder.subOrders[0].shopName);
  T('sub-order 2 routed to Jaffna Auto Spares', 'Jaffna Auto Spares', crossDockOrder.subOrders[1].shopName);

  // Advance Sub-Order Status
  const advanceSubRes = await fetch(`${base}/api/v1/orders/sub-orders/sub-8891-cgm`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: warehouse.cookie },
    body: JSON.stringify({
      status: 'READY_FOR_COURIER',
      courierPartner: 'Koombiyo Delivery',
      waybillCode: 'KMB-WP-884021',
    }),
  });
  T('advance sub-order status returns 200', 200, advanceSubRes.status);
  const advanceSubData = await advanceSubRes.json();
  T('sub-order status is READY_FOR_COURIER', 'READY_FOR_COURIER', advanceSubData.subOrder.status);
  T('waybillCode assigned KMB-WP-884021', 'KMB-WP-884021', advanceSubData.subOrder.waybillCode);

  // 4. Warehouse Central Inventory API
  const invRes = await fetch(`${base}/api/v1/warehouse/inventory`, {
    headers: { Cookie: warehouse.cookie },
  });
  T('GET /api/v1/warehouse/inventory returns 200', 200, invRes.status);
  const invData = await invRes.json();
  T('inventory contains SKUs', true, invData.inventory.length >= 6);
  T('inventory summary totalValuationLkr > 1,000,000', true, invData.summary.totalValuationLkr > 1000000);
  T('item wh-item-001 has 5-tier bin location', 'WH-A-01-R02-S1-B04', invData.inventory[0].binLocation);

  // Stock Adjustment (+16 units)
  const adjustRes = await fetch(`${base}/api/v1/warehouse/inventory/wh-item-001/adjust`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: warehouse.cookie },
    body: JSON.stringify({
      delta: 16,
      reason: 'RESTOCK_INTAKE',
    }),
  });
  T('adjust stock returns 200', 200, adjustRes.status);
  const adjustData = await adjustRes.json();
  T('onHandQty increased from 84 to 100', 100, adjustData.item.onHandQty);
  T('availableQty increased from 72 to 88', 88, adjustData.item.availableQty);

  // Bin Reassignment
  const binRes = await fetch(`${base}/api/v1/warehouse/inventory/wh-item-001/reassign-bin`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: warehouse.cookie },
    body: JSON.stringify({
      newBinLocation: 'WH-A-02-R01-S3-B09',
    }),
  });
  T('reassign bin location returns 200', 200, binRes.status);
  const binData = await binRes.json();
  T('new bin location is WH-A-02-R01-S3-B09', 'WH-A-02-R01-S3-B09', binData.item.binLocation);

  // 5. Courier Handover Manifest Generation
  const manifestRes = await fetch(`${base}/api/v1/warehouse/batches`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: warehouse.cookie },
    body: JSON.stringify({
      courierPartner: 'Koombiyo Delivery',
      subOrderIds: ['sub-8891-cgm', 'sub-8891-jas'],
    }),
  });
  T('generate courier manifest returns 200', 200, manifestRes.status);
  const manifestData = await manifestRes.json();
  T('manifest batch code prefix is DISP-KOO', true, manifestData.batch.batchCode.startsWith('DISP-KOO'));
  T('manifest totalParcelsCount is 2', 2, manifestData.batch.totalParcelsCount);

  // 6. RBAC API Security: CATALOG_CURATOR forbidden from warehouse stock adjustment (403)
  const curatorForbidRes = await fetch(`${base}/api/v1/warehouse/inventory/wh-item-001/adjust`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: curator.cookie },
    body: JSON.stringify({ delta: 5, reason: 'ILLEGAL_ADJUSTMENT' }),
  });
  T('CATALOG_CURATOR forbidden from stock adjustment (403)', 403, curatorForbidRes.status);

  // 7. Audit Trail Verification
  const auditRes = await fetch(`${base}/api/v1/audit-logs`, {
    headers: { Cookie: admin.cookie },
  });
  const auditData = await auditRes.json();
  const stockAdjustLogs = auditData.logs.filter((l) => l.action === 'WAREHOUSE_STOCK_ADJUST');
  const binReassignLogs = auditData.logs.filter((l) => l.action === 'WAREHOUSE_BIN_REASSIGN');
  const manifestLogs = auditData.logs.filter((l) => l.action === 'DISPATCH_MANIFEST_CREATE');
  T('audit trail contains WAREHOUSE_STOCK_ADJUST', true, stockAdjustLogs.length >= 1);
  T('audit trail contains WAREHOUSE_BIN_REASSIGN', true, binReassignLogs.length >= 1);
  T('audit trail contains DISPATCH_MANIFEST_CREATE', true, manifestLogs.length >= 1);

  console.log('\n--- SUPER ADMIN P6 ORDERS & WAREHOUSE RESULTS ---');
  console.log(rows.join('\n'));
  console.log('\nAll P6 tests passed successfully!\n');
} finally {
  cleanup();
}
