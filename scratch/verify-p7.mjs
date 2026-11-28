import { spawn } from 'node:child_process';

const port = 3157;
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
  const admin = await loginAs('admin@sparesell.lk', 'SuperAdmin1@2026');
  T('SUPER_ADMIN login (Anura Jayasinghe)', 200, admin.status);

  const finance = await loginAs('finance@sparesell.lk', 'Finance1@2026');
  T('FINANCE_AUDITOR login (Sachini Gamage)', 200, finance.status);

  const warehouse = await loginAs('warehouse@sparesell.lk', 'Warehouse1@2026');
  T('WAREHOUSE_DISPATCHER login (Rohan Bandara)', 200, warehouse.status);

  // 2. Financial Settlements Page Access
  const shopsPageRes = await fetch(`${base}/shops`, {
    headers: { Cookie: finance.cookie },
    redirect: 'manual',
  });
  T('finance auditor access to /shops (200)', 200, shopsPageRes.status);

  // 3. Settlements API
  const setRes = await fetch(`${base}/api/v1/settlements`, {
    headers: { Cookie: finance.cookie },
  });
  T('GET /api/v1/settlements returns 200', 200, setRes.status);
  const setData = await setRes.json();
  T('settlements contains 3 partner shops', 3, setData.settlements.length);
  T('summary has totalPendingPayoutLkr > 300,000', true, setData.summary.totalPendingPayoutLkr > 300000);

  // 4. Export Corporate Bank Batch CSV
  const csvRes = await fetch(`${base}/api/v1/settlements/export-csv`, {
    headers: { Cookie: finance.cookie },
  });
  T('export corporate bank CSV returns 200', 200, csvRes.status);
  const contentType = csvRes.headers.get('content-type') || '';
  T('CSV content-type is text/csv', true, contentType.includes('text/csv'));
  const csvText = await csvRes.text();
  T('CSV includes BeneficiaryName header', true, csvText.includes('BeneficiaryName'));
  T('CSV includes Colombo Genuine Motors', true, csvText.includes('Colombo Genuine Motors'));
  T('CSV includes Commercial Bank code 7056', true, csvText.includes('7056'));

  // 5. Authorize Payout Batch (SUPER_ADMIN)
  const payRes = await fetch(`${base}/api/v1/settlements`, {
    method: 'POST',
    headers: { Cookie: admin.cookie },
  });
  T('authorize settlement batch returns 200', 200, payRes.status);
  const payData = await payRes.json();
  T('settled 3 partner shops', 3, payData.settledCount);

  // 6. Audit Trail UI Access & API
  const auditPageRes = await fetch(`${base}/audit-logs`, {
    headers: { Cookie: admin.cookie },
    redirect: 'manual',
  });
  T('super admin access to /audit-logs (200)', 200, auditPageRes.status);

  const warehouseAuditRes = await fetch(`${base}/audit-logs`, {
    headers: { Cookie: warehouse.cookie },
    redirect: 'manual',
  });
  T('warehouse dispatcher forbidden from /audit-logs (307)', 307, warehouseAuditRes.status);

  const auditApiRes = await fetch(`${base}/api/v1/audit-logs?limit=100`, {
    headers: { Cookie: admin.cookie },
  });
  T('GET /api/v1/audit-logs returns 200', 200, auditApiRes.status);
  const auditApiData = await auditApiRes.json();
  T('audit logs total entries >= 10', true, auditApiData.total >= 10);
  T('audit log has field diffs', true, auditApiData.logs.some((l) => l.diff && Object.keys(l.diff).length > 0));

  console.log('\n--- SUPER ADMIN P7 SETTLEMENTS & AUDIT LOG RESULTS ---');
  console.log(rows.join('\n'));
  console.log('\nAll P7 tests passed successfully!\n');
} finally {
  cleanup();
}
