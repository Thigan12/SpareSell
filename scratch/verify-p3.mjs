import { spawn } from 'node:child_process';

const port = 3152;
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
  // Login helpers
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

  const curator = await loginAs('catalog@sparesell.lk', 'Curator1@2026');
  T('CATALOG_CURATOR login (Dilshan Silva)', 200, curator.status);

  const warehouse = await loginAs('warehouse@sparesell.lk', 'Warehouse1@2026');
  T('WAREHOUSE_DISPATCHER login (Rohan Bandara)', 200, warehouse.status);

  // 1. RBAC Access to /catalog & /pricing-discounts
  {
    const r = await fetch(`${base}/catalog`, { headers: { Cookie: curator.cookie } });
    T('curator access to /catalog (200)', 200, r.status);
    const html = await r.text();
    T('/catalog HTML renders Master Catalog', true, html.includes('Master Catalog &amp; Feed Curation') || html.includes('Master Catalog & Feed Curation'));
    T('/catalog HTML renders Shop Feed Queue tab', true, html.includes('Shop Feed Queue'));
  }

  {
    const r = await fetch(`${base}/pricing-discounts`, { headers: { Cookie: curator.cookie } });
    T('curator access to /pricing-discounts (200)', 200, r.status);
    const html = await r.text();
    T('/pricing-discounts HTML renders Pricing Matrix', true, html.includes('E-Commerce Pricing &amp; Margin Protection') || html.includes('E-Commerce Pricing & Margin Protection'));
    T('/pricing-discounts HTML renders Gross Margin column', true, html.includes('Gross Margin'));
  }

  {
    const r = await fetch(`${base}/catalog`, {
      headers: { Cookie: warehouse.cookie },
      redirect: 'manual',
    });
    T('warehouse dispatcher forbidden from /catalog (307 redirect)', 307, r.status);
  }

  // 2. API /api/v1/catalog
  {
    const r = await fetch(`${base}/api/v1/catalog`, { headers: { Cookie: curator.cookie } });
    T('API /api/v1/catalog returns 200', 200, r.status);
    const data = await r.json();
    T('API returns master products list', true, Array.isArray(data.products) && data.products.length >= 6);
  }

  // 3. API /api/v1/catalog/curation-feed
  {
    const r = await fetch(`${base}/api/v1/catalog/curation-feed`, { headers: { Cookie: curator.cookie } });
    T('API /api/v1/catalog/curation-feed returns 200', 200, r.status);
    const data = await r.json();
    T('API returns raw feed items from partner shops', true, Array.isArray(data.items) && data.items.length >= 3);
  }

  // 4. API /api/v1/catalog/[id] - Toggle Publish
  {
    const r = await fetch(`${base}/api/v1/catalog/prod-osram-led-06`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: curator.cookie },
      body: JSON.stringify({ action: 'TOGGLE_PUBLISH' }),
    });
    T('toggle publish returns 200', 200, r.status);
    const data = await r.json();
    T('osram led isPublished toggled to true', true, data.isPublished);
  }

  // 5. API /api/v1/catalog/[id] - Update Sovereign Sale Price and Discounts
  {
    const r = await fetch(`${base}/api/v1/catalog/prod-denso-oil-01`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: curator.cookie },
      body: JSON.stringify({
        salePriceLkr: 2950,
        regularPriceLkr: 3200,
        discountType: 'PERCENTAGE',
        discountValue: 10,
        discountBadge: '10% OFF PROMO',
      }),
    });
    T('update sovereign price returns 200', 200, r.status);
    const data = await r.json();
    T('updated sale price is 2950', 2950, data.product?.salePriceLkr);
    T('updated discount badge is 10% OFF PROMO', '10% OFF PROMO', data.product?.discountBadge);
  }

  // 6. API /api/v1/catalog/[id] - Multi-Merchant Offer Switch
  {
    const r = await fetch(`${base}/api/v1/catalog/prod-denso-oil-01`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: curator.cookie },
      body: JSON.stringify({
        newPrimaryShopId: 'SHP-02',
      }),
    });
    T('switch primary merchant returns 200', 200, r.status);
    const data = await r.json();
    T('new primary shop is Jaffna Auto Spares (SHP-02)', 'SHP-02', data.product?.primaryShopId);
    T('new primary base price lowered to 1850', 1850, data.product?.primaryShopBasePriceLkr);
  }

  // 7. Verify Audit Trail Recorded the Price and Merchant Changes
  {
    const admin = await loginAs('admin@sparesell.lk', 'SuperAdmin1@2026');
    const r = await fetch(`${base}/api/v1/audit-logs?entityId=prod-denso-oil-01`, {
      headers: { Cookie: admin.cookie },
    });
    T('audit logs query for edited product returns 200', 200, r.status);
    const data = await r.json();
    T('audit logs captured price/merchant updates', true, Array.isArray(data.logs) && data.logs.length >= 2);
  }

} finally {
  cleanup();
  console.log('\n--- SUPER ADMIN P3 VERIFICATION RESULTS ---');
  rows.forEach((row) => console.log(row));
}
