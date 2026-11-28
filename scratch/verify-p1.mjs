import { spawn } from 'node:child_process';

const port = 3145;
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
    `${verdict} | ${name.padEnd(58)} | ideal ${idealStr.padEnd(4)} | actual ${actualStr}`
  );
}

try {
  // 1. Input validations & Security
  {
    const r = await fetch(`${base}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'bademail', password: 'SuperAdmin1@2026' }),
    });
    T('login malformed email', 400, r.status);
  }

  {
    const r = await fetch(`${base}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@sparesell.lk', password: '123' }),
    });
    T('login short password (<6 chars)', 400, r.status);
  }

  {
    const r = await fetch(`${base}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@sparesell.lk', password: 'WrongPassword' }),
    });
    T('login wrong password', 401, r.status);
  }

  // Lockout after 5 failed attempts
  let lastStatus = 0;
  for (let i = 0; i < 6; i++) {
    const r = await fetch(`${base}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'lockout.probe@sparesell.lk', password: 'WrongPassword' }),
    });
    lastStatus = r.status;
  }
  T('5 failed attempts -> 429 Account Lockout', 429, lastStatus);

  {
    const r = await fetch(`${base}/api/v1/audit-logs`, {
      headers: { Cookie: 'sparesell_admin_session=forged.signature' },
    });
    T('forged session cookie rejected', 401, r.status);
  }

  // 2. Role Logins & Session Token extraction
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

  const curator = await loginAs('catalog@sparesell.lk', 'Curator1@2026');
  T('CATALOG_CURATOR login (Dilshan Silva)', 200, curator.status);

  const finance = await loginAs('finance@sparesell.lk', 'Finance1@2026');
  T('FINANCE_AUDITOR login (Sachini Gamage)', 200, finance.status);

  const warehouse = await loginAs('warehouse@sparesell.lk', 'Warehouse1@2026');
  T('WAREHOUSE_DISPATCHER login (Rohan Bandara)', 200, warehouse.status);

  // 3. RBAC Audit Log API Permissions
  {
    const r = await fetch(`${base}/api/v1/audit-logs`, {
      headers: { Cookie: admin.cookie },
    });
    T('audit logs query by SUPER_ADMIN (200)', 200, r.status);
  }

  {
    const r = await fetch(`${base}/api/v1/audit-logs`, {
      headers: { Cookie: finance.cookie },
    });
    T('audit logs query by FINANCE_AUDITOR (200)', 200, r.status);
  }

  {
    const r = await fetch(`${base}/api/v1/audit-logs`, {
      headers: { Cookie: curator.cookie },
    });
    T('audit logs query blocked for CATALOG_CURATOR (403)', 403, r.status);
  }

  {
    const r = await fetch(`${base}/api/v1/audit-logs`, {
      headers: { Cookie: warehouse.cookie },
    });
    T('audit logs query blocked for WAREHOUSE_DISPATCHER (403)', 403, r.status);
  }

  // 4. Middleware Route Protection
  {
    const r = await fetch(`${base}/overview`, { redirect: 'manual' });
    T('unauthenticated /overview redirects to /login (307)', 307, r.status);
  }

  {
    const r = await fetch(`${base}/login`, {
      headers: { Cookie: admin.cookie },
      redirect: 'manual',
    });
    T('authenticated user visiting /login redirects to /overview (307)', 307, r.status);
  }

  {
    const r = await fetch(`${base}/catalog`, {
      headers: { Cookie: warehouse.cookie },
      redirect: 'manual',
    });
    T('warehouse dispatcher forbidden from /catalog (redirects to /overview)', 307, r.status);
  }

  // 5. User Profile /api/v1/auth/me
  {
    const r = await fetch(`${base}/api/v1/auth/me`, {
      headers: { Cookie: admin.cookie },
    });
    T('profile endpoint /api/v1/auth/me returns 200', 200, r.status);
    const data = await r.json();
    T('profile data matches authenticated admin', 'SUPER_ADMIN', data.user?.role);
  }

  // 6. Logout
  {
    const r = await fetch(`${base}/api/v1/auth/logout`, {
      method: 'POST',
      headers: { Cookie: admin.cookie },
    });
    T('staff logout returns 200', 200, r.status);
  }
} finally {
  cleanup();
  console.log('\n--- VERIFICATION PROBE RESULTS ---');
  rows.forEach((row) => console.log(row));
}
