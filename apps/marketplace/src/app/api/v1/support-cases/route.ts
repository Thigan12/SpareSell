import { createHash } from 'node:crypto';
import { prisma } from '@sparesell/database';
import { supportReplySchema } from '@sparesell/shared';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

const requestSchema = z.object({ key: z.string().regex(/^[0-9a-f]{64}$/), message: supportReplySchema.optional() });
const select = {
  id: true, orderNumber: true, category: true, description: true, status: true, createdAt: true,
  replies: { select: { id: true, authorRole: true, message: true, createdAt: true },
    orderBy: { createdAt: 'asc' as const }, take: 200 },
};

export async function POST(request: NextRequest) {
  if (Number(request.headers.get('content-length')) > 8_192) {
    return NextResponse.json({ error: 'Request is too large' }, { status: 413 });
  }
  const parsed = requestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid case access key or reply' }, { status: 400 });
  const where = { accessTokenHash: createHash('sha256').update(parsed.data.key).digest('hex') };
  try {
    const ticket = parsed.data.message
      ? await prisma.marketplaceSupportTicket.update({
        where, select, data: { status: 'IN_REVIEW', resolvedAt: null,
          replies: { create: { authorRole: 'CUSTOMER', message: parsed.data.message } } },
      })
      : await prisma.marketplaceSupportTicket.findUnique({ where, select });
    if (!ticket) return NextResponse.json({ error: 'Case not found' }, { status: 404 });
    return NextResponse.json({ ticket }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2025') {
      return NextResponse.json({ error: 'Case not found' }, { status: 404 });
    }
    return NextResponse.json({ error: 'Support service temporarily unavailable' }, { status: 503 });
  }
}
