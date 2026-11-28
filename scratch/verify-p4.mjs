import { spawn } from 'node:child_process';

const port = 3154;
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
    if (res.status !== 200) {
      const errText = await res.text();
      console.error(`Login failed for ${email} (${res.status}):`, errText);
    }
    const setCookie = res.headers.get('set-cookie') || '';
    const match = setCookie.match(/sparesell_admin_session=[^;]+/);
    const cookie = match ? match[0] : '';
    return { status: res.status, cookie };
  }

  // 1. Logins
  const curator = await loginAs('catalog@sparesell.lk', 'Curator1@2026');
  T('CATALOG_CURATOR login (Dilshan Silva)', 200, curator.status);

  const warehouse = await loginAs('warehouse@sparesell.lk', 'Warehouse1@2026');
  T('WAREHOUSE_DISPATCHER login (Rohan Bandara)', 200, warehouse.status);

  // 2. Fetch Margin Alerts API
  const alertsRes = await fetch(`${base}/api/v1/margin-alerts`, {
    headers: { Cookie: curator.cookie },
  });
  T('GET /api/v1/margin-alerts returns 200', 200, alertsRes.status);
  const alertsData = await alertsRes.json();
  T('margin alerts has alerts array', true, Array.isArray(alertsData.alerts));
  T('summary has unacknowledgedCount >= 2', true, alertsData.summary.unacknowledgedCount >= 2);
  T('summary has criticalLossCount >= 1', true, alertsData.summary.criticalLossCount >= 1);

  // 3. Test 1-Click Action: AUTO_ADJUST_PRICE on alert-001 (Denso Oil Filter)
  const resolveAutoRes = await fetch(`${base}/api/v1/margin-alerts/alert-001/resolve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: curator.cookie },
    body: JSON.stringify({ action: 'AUTO_ADJUST_PRICE', targetMarginPercent: 18 }),
  });
  T('AUTO_ADJUST_PRICE on alert-001 returns 200', 200, resolveAutoRes.status);
  const resolveAutoData = await resolveAutoRes.json();
  T('alert-001 isAcknowledged is true', true, resolveAutoData.alert.isAcknowledged);
  T('alert-001 status restored to HEALTHY', 'HEALTHY', resolveAutoData.alert.status);
  T('alert-001 retail price bumped to protect margin', true, resolveAutoData.alert.websiteSalePriceLkr >= 2900);

  // 4. Test 1-Click Action: SWITCH_SHOP on alert-002 (Brembo Pads)
  const resolveSwitchRes = await fetch(`${base}/api/v1/margin-alerts/alert-002/resolve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: curator.cookie },
    body: JSON.stringify({ action: 'SWITCH_SHOP' }),
  });
  T('SWITCH_SHOP on alert-002 returns 200', 200, resolveSwitchRes.status);
  const resolveSwitchData = await resolveSwitchRes.json();
  T('alert-002 isAcknowledged is true', true, resolveSwitchData.alert.isAcknowledged);
  T('alert-002 primary supplier switched to Colombo Genuine Motors', 'Colombo Genuine Motors', resolveSwitchData.alert.shopName);
  T('alert-002 base cost lowered to 12200', 12200, resolveSwitchData.alert.shopBasePriceLkr);

  // 5. Test 1-Click Action: UNPUBLISH on alert-003 (Amaron Battery)
  const resolveUnpublishRes = await fetch(`${base}/api/v1/margin-alerts/alert-003/resolve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: curator.cookie },
    body: JSON.stringify({ action: 'UNPUBLISH' }),
  });
  T('UNPUBLISH on alert-003 returns 200', 200, resolveUnpublishRes.status);
  const resolveUnpublishData = await resolveUnpublishRes.json();
  T('alert-003 isAcknowledged is true', true, resolveUnpublishData.alert.isAcknowledged);

  // Verify master product is unpublished in catalog
  const prodRes = await fetch(`${base}/api/v1/catalog/prod-amaron-bat-04`, {
    headers: { Cookie: curator.cookie },
  });
  const prodData = await prodRes.json();
  T('prod-amaron-bat-04 isPublished is false', false, prodData.product.isPublished);

  // 6. Test Restock Price Hike Simulator
  const simRes = await fetch(`${base}/api/v1/margin-alerts/simulate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: curator.cookie },
    body: JSON.stringify({
      productId: 'prod-denso-spark-03',
      shopId: 'SHP-01',
      newBasePriceLkr: 21000, // Retail is 18500 -> will trigger CRITICAL_LOSS (-2500 LKR)
    }),
  });
  T('simulate restock price hike returns 200', 200, simRes.status);
  const simData = await simRes.json();
  T('watchdog triggered CRITICAL_LOSS alert', 'CRITICAL_LOSS', simData.alert.status);
  T('watchdog recorded negative gross margin', true, simData.alert.grossMarginLkr < 0);

  // 7. Test RBAC: WAREHOUSE_DISPATCHER cannot resolve margin alerts (403 Forbidden)
  const forbidRes = await fetch(`${base}/api/v1/margin-alerts/${simData.alert.id}/resolve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: warehouse.cookie },
    body: JSON.stringify({ action: 'UNPUBLISH' }),
  });
  T('WAREHOUSE_DISPATCHER forbidden from resolving margin alert (403)', 403, forbidRes.status);

  // 8. Verify Audit Trail captured margin resolutions (using SUPER_ADMIN credentials)
  const admin = await loginAs('admin@sparesell.lk', 'SuperAdmin1@2026');
  T('SUPER_ADMIN login (Anura Jayasinghe)', 200, admin.status);

  const auditRes = await fetch(`${base}/api/v1/audit-logs`, {
    headers: { Cookie: admin.cookie },
  });
  T('GET /api/v1/audit-logs as SUPER_ADMIN returns 200', 200, auditRes.status);
  const auditData = await auditRes.json();
  const marginAuditLogs = auditData.logs.filter((l) => l.action === 'MARGIN_ALERT_RESOLVE');
  T('audit trail contains MARGIN_ALERT_RESOLVE entries', true, marginAuditLogs.length >= 4);

  console.log('\n--- SUPER ADMIN P4 RACING RED MARGIN ENGINE RESULTS ---');
  console.log(rows.join('\n'));
  console.log('\nAll P4 tests passed successfully!\n');
} finally {
  cleanup();
}
