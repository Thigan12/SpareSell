import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@sparesell/database';
import { authenticateAdminApi } from '@/server/auth/api-auth';

export async function GET(request: NextRequest) {
  const auth = authenticateAdminApi(request, ['SUPER_ADMIN']);
  if ('errorResponse' in auth) return auth.errorResponse;

  const [merchantApplications, supportTickets] = await Promise.all([
    prisma.merchantApplication.findMany({ orderBy: { createdAt: 'desc' }, take: 100 }),
    prisma.marketplaceSupportTicket.findMany({ omit: { accessTokenHash: true }, orderBy: { createdAt: 'desc' }, take: 100 }),
  ]);
  return NextResponse.json({ merchantApplications, supportTickets }, {
    headers: { 'Cache-Control': 'private, no-store' },
  });
}
