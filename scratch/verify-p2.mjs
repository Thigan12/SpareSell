import { spawn } from 'node:child_process';

const port = 3148;
const base = `http://127.0.0.1:${port}`;
const nextBin = 'c:\\Users\\thiga\\Desktop\\SpareSell\\node_modules\\next\\dist\\bin\\next';
const workDir = 'c:\\Users\\thiga\\Desktop\\SpareSell\\apps\\super-admin';

process.env.SPARESELL_SUPER_ADMIN_SECRET =
  'sparesell-super-admin-prod-secret-2026-minimum-32-chars-long';

console.log('[1/4] Starting Next.js Super Admin production server on port', port);
const proc = spawn('node', [nextBin, 'start', '-p', String(port), '-H', '127.0.0.1'], {
  cwd: workDir,
  env: process.env,
  stdio: 'ignore',
});

function cleanup() {
  try {
    proc.kill();
  } catch {}
}
process.on('exit', cleanup);
process.on('SIGINT', cleanup);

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
}

try {
  // 1. Role Logins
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

  const admin = await loginAs('admin@sparesell.lk', 'SuperAdmin1@2026');
  T('SUPER_ADMIN login (Anura Jayasinghe)', 200, admin.status);

  const warehouse = await loginAs('warehouse@sparesell.lk', 'Warehouse1@2026');
  T('WAREHOUSE_DISPATCHER login (Rohan Bandara)', 200, warehouse.status);

  // 2. Overview Page Verification
  const overviewRes = await fetch(`${base}/overview`, {
    headers: { Cookie: admin.cookie },
  });
  T('/overview page status', 200, overviewRes.status);
  const overviewHtml = await overviewRes.text();

  // 3. 6 Executive KPI Metrics Present
  T('KPI 1 present: Total Platform GMV', true, overviewHtml.includes('Total Platform GMV'));
  T('KPI 2 present: Margin Protection Alerts', true, overviewHtml.includes('Margin Protection Alerts'));
  T('KPI 3 present: Pending Bank Slips', true, overviewHtml.includes('Pending Bank Slips'));
  T('KPI 4 present: Orders in Dispatch', true, overviewHtml.includes('Orders in Dispatch'));
  T('KPI 5 present: Central Warehouse Stock', true, overviewHtml.includes('Central Warehouse Stock'));
  T('KPI 6 present: Partner Payouts Due', true, overviewHtml.includes('Partner Payouts Due'));

  // 4. Critical Racing Red Alert Table & Bank Slip Queue
  T('Racing Red Watchdog table rendered', true, overviewHtml.includes('Critical Margin Protection Watchdog'));
  T('Denso Oil Filter price hike breach displayed', true, overviewHtml.includes('Denso Oil Filter Toyota'));
  T('Negative margin (-Rs. 200) displayed', true, overviewHtml.includes('-Rs. 200'));
  T('Bank Transfer Verification section rendered', true, overviewHtml.includes('High-Risk Bank Transfer Verification'));
  T('Order #ORD-2026-8891 present in queue preview', true, overviewHtml.includes('ORD-2026-8891'));
  T('Orugodawatta Logistics Hub telemetry present', true, overviewHtml.includes('Orugodawatta Logistics Hub'));

  // 5. Shell & Navigation Elements
  T('Brand Crest SpareSell ADMIN rendered', true, overviewHtml.includes('SpareSell'));
  T('Quick search button rendered', true, overviewHtml.includes('Quick command search'));
  T('Notification hub trigger rendered', true, overviewHtml.includes('Toggle system notifications'));

  // 6. Role Protection & Forbidden Banner Check
  const forbiddenRes = await fetch(`${base}/catalog`, {
    headers: { Cookie: warehouse.cookie },
    redirect: 'manual',
  });
  T('warehouse dispatcher forbidden from /catalog (redirects 307)', 307, forbiddenRes.status);
  const redirectTarget = forbiddenRes.headers.get('location') || '';
  T('redirect target has forbidden=1 flag', true, redirectTarget.includes('forbidden=1'));

  const redirectUrl = redirectTarget.startsWith('http') ? redirectTarget : `${base}${redirectTarget}`;
  const bouncedPageRes = await fetch(redirectUrl, {
    headers: { Cookie: warehouse.cookie },
  });
  const bouncedHtml = await bouncedPageRes.text();
  T('Role Access Restricted alert banner rendered on bounced page', true, bouncedHtml.includes('Role Access Restricted'));

} finally {
  cleanup();
  console.log('\n--- SUPER ADMIN P2 VERIFICATION RESULTS ---');
  rows.forEach((row) => console.log(row));
}
