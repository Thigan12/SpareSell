import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@sparesell/database';
import { authenticateAdminApi } from '@/server/auth/api-auth';

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = authenticateAdminApi(request, ['SUPER_ADMIN', 'FINANCE_AUDITOR']);
  if ('errorResponse' in auth) return auth.errorResponse;

  const { id } = await params;
  const slip = await prisma.bankSlipRecord.findUnique({
    where: { id }, select: { fileMimeType: true, slipFileBytes: true },
  });
  const extensions: Record<string, string> = {
    'image/webp': 'webp', 'image/png': 'png', 'image/jpeg': 'jpg', 'application/pdf': 'pdf',
  };
  const extension = slip && extensions[slip.fileMimeType];
  if (!slip?.slipFileBytes || !extension) {
    return NextResponse.json({ error: 'Bank slip file not found' }, { status: 404 });
  }
  return new NextResponse(new Uint8Array(slip.slipFileBytes), {
    headers: {
      'Content-Type': slip.fileMimeType,
      'Content-Disposition': `${extension === 'pdf' ? 'attachment' : 'inline'}; filename="bank-slip.${extension}"`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
    },
  });
}
