import { NextRequest, NextResponse } from 'next/server';
import { authenticateAdminApi } from '@/server/auth/api-auth';
import { prisma } from '@sparesell/database';

function escapeHtml(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

export async function GET(request: NextRequest) {
  const auth = authenticateAdminApi(request, ['SUPER_ADMIN', 'WAREHOUSE_DISPATCHER']);
  if ('errorResponse' in auth) return auth.errorResponse;

  const batchId = request.nextUrl.searchParams.get('batchId');
  const batch = batchId ? await prisma.warehouseDispatchBatch.findUnique({ where: { id: batchId },
    include: { subOrders: { select: { subOrderNumber: true, waybillCode: true } } },
  }) : null;
  if (!batch) return NextResponse.json({ error: 'Dispatch batch not found' }, { status: 404 });

  const rows = batch.subOrders.map((order) =>
    `<tr><td>${escapeHtml(order.subOrderNumber)}</td><td>${escapeHtml(order.waybillCode ?? '')}</td></tr>`
  ).join('');

  return new NextResponse(`<!doctype html>
<html lang="en"><meta charset="utf-8"><title>Dispatch manifest</title>
<style>body{font:16px system-ui;margin:2rem}td,th{border:1px solid #bbb;padding:.5rem;text-align:left}table{border-collapse:collapse}</style>
<h1>Dispatch manifest</h1>
<p>Batch ${escapeHtml(batch.batchCode)}</p>
<p>Courier ${escapeHtml(batch.courierPartner)} · ${batch.totalParcelsCount} parcels</p>
<table><thead><tr><th>Sub-order</th><th>Waybill</th></tr></thead><tbody>${rows}</tbody></table>
</html>`, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'private, no-store',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'",
    },
  });
}
