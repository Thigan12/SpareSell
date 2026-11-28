import { spawn } from 'node:child_process';

const port = 3155;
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
  const finance = await loginAs('finance@sparesell.lk', 'Finance1@2026');
  T('FINANCE_AUDITOR login (Sachini Gamage)', 200, finance.status);

  const curator = await loginAs('catalog@sparesell.lk', 'Curator1@2026');
  T('CATALOG_CURATOR login (Dilshan Silva)', 200, curator.status);

  const admin = await loginAs('admin@sparesell.lk', 'SuperAdmin1@2026');
  T('SUPER_ADMIN login (Anura Jayasinghe)', 200, admin.status);

  // 2. UI RBAC Access to /payments
  const financePageRes = await fetch(`${base}/payments`, {
    headers: { Cookie: finance.cookie },
    redirect: 'manual',
  });
  T('finance auditor access to /payments (200)', 200, financePageRes.status);

  const curatorPageRes = await fetch(`${base}/payments`, {
    headers: { Cookie: curator.cookie },
    redirect: 'manual',
  });
  T('catalog curator forbidden from /payments (307 redirect)', 307, curatorPageRes.status);

  // 3. API: Fetch Slips
  const slipsRes = await fetch(`${base}/api/v1/payments/slips`, {
    headers: { Cookie: finance.cookie },
  });
  T('GET /api/v1/payments/slips returns 200', 200, slipsRes.status);
  const slipsData = await slipsRes.json();
  T('slips queue contains items', true, slipsData.slips.length >= 3);
  T('summary has pendingSlipsCount >= 2', true, slipsData.summary.pendingSlipsCount >= 2);
  T('summary has suspectedFraudCount >= 1', true, slipsData.summary.suspectedFraudCount >= 1);

  // 4. Verification Workflow: Approve Valid Slip (slip-ord-8891)
  const approveRes = await fetch(`${base}/api/v1/payments/slips/slip-ord-8891/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: finance.cookie },
    body: JSON.stringify({ action: 'APPROVE' }),
  });
  T('approve valid slip returns 200', 200, approveRes.status);
  const approveData = await approveRes.json();
  T('slip verificationStatus is APPROVED', 'APPROVED', approveData.slip.verificationStatus);
  T('order paymentStatus is SLIP_APPROVED', 'SLIP_APPROVED', approveData.order.paymentStatus);
  T('sub-orders transitioned to ROUTED_TO_SHOP', 'ROUTED_TO_SHOP', approveData.order.subOrders[0].status);

  // 5. Duplicate Reference Fraud Detection & Rejection (slip-ord-8893)
  const fraudSlipRes = await fetch(`${base}/api/v1/payments/slips/slip-ord-8893`, {
    headers: { Cookie: finance.cookie },
  });
  const fraudSlipData = await fraudSlipRes.json();
  T('fraud slip flagged isDuplicateReference', true, fraudSlipData.slip.isDuplicateReference);
  T('fraud slip matched prior order ORD-2026-8710', 'ORD-2026-8710', fraudSlipData.slip.matchedOrderNumbers[0]);

  // Reject fraud slip
  const rejectRes = await fetch(`${base}/api/v1/payments/slips/slip-ord-8893/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: finance.cookie },
    body: JSON.stringify({
      action: 'REJECT',
      rejectionReason: 'DUPLICATE_REFERENCE_NUMBER',
      rejectionNotes: 'Reference BOC-TXN-984421 was already approved on prior order.',
    }),
  });
  T('reject fraud slip returns 200', 200, rejectRes.status);
  const rejectData = await rejectRes.json();
  T('fraud slip marked SUSPECTED_FRAUD', 'SUSPECTED_FRAUD', rejectData.slip.verificationStatus);
  T('customerReuploadUrl generated', true, rejectData.customerReuploadUrl.includes('reupload-slip'));

  // 6. COD Confirmation Queue
  const codListRes = await fetch(`${base}/api/v1/payments/cod`, {
    headers: { Cookie: finance.cookie },
  });
  T('GET /api/v1/payments/cod returns 200', 200, codListRes.status);
  const codListData = await codListRes.json();
  const pendingCod = codListData.orders.find((o) => o.id === 'ord-8894');
  T('found pending COD order ord-8894', true, !!pendingCod);

  // Confirm COD Order
  const confirmCodRes = await fetch(`${base}/api/v1/payments/cod/ord-8894/confirm`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: finance.cookie },
    body: JSON.stringify({ notes: 'Customer confirmed phone and delivery address at garage.' }),
  });
  T('confirm COD order returns 200', 200, confirmCodRes.status);
  const confirmCodData = await confirmCodRes.json();
  T('COD order paymentStatus is COD_CONFIRMED', 'COD_CONFIRMED', confirmCodData.order.paymentStatus);
  T('COD sub-orders routed to shop', 'ROUTED_TO_SHOP', confirmCodData.order.subOrders[0].status);

  // 7. RBAC API: CATALOG_CURATOR forbidden from verifying slips (403)
  const curatorForbiddenRes = await fetch(`${base}/api/v1/payments/slips/slip-ord-8892/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: curator.cookie },
    body: JSON.stringify({ action: 'APPROVE' }),
  });
  T('CATALOG_CURATOR forbidden from slip verification (403)', 403, curatorForbiddenRes.status);

  // 8. Audit Trail Verification
  const auditRes = await fetch(`${base}/api/v1/audit-logs`, {
    headers: { Cookie: admin.cookie },
  });
  const auditData = await auditRes.json();
  const slipApproveLogs = auditData.logs.filter((l) => l.action === 'BANK_SLIP_APPROVE');
  const slipRejectLogs = auditData.logs.filter((l) => l.action === 'BANK_SLIP_REJECT');
  const codConfirmLogs = auditData.logs.filter((l) => l.action === 'COD_ORDER_CONFIRM');
  T('audit log contains BANK_SLIP_APPROVE', true, slipApproveLogs.length >= 1);
  T('audit log contains BANK_SLIP_REJECT', true, slipRejectLogs.length >= 1);
  T('audit log contains COD_ORDER_CONFIRM', true, codConfirmLogs.length >= 1);

  console.log('\n--- SUPER ADMIN P5 BANK SLIP & COD VERIFICATION RESULTS ---');
  console.log(rows.join('\n'));
  console.log('\nAll P5 tests passed successfully!\n');
} finally {
  cleanup();
}
