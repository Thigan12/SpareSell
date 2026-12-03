import { prisma } from '@sparesell/database';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

const quoteSchema = z.object({ offerIds: z.array(z.string().min(1).max(100)).min(1).max(50) });

export async function POST(request: NextRequest) {
  const parsed = quoteSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid cart' }, { status: 400 });
  try {
    const offers = await prisma.shopPartOffer.findMany({
      where: { id: { in: parsed.data.offerIds }, product: { isPublished: true }, shop: { activeStatus: 'ACTIVE' } },
      select: { id: true, productId: true, stockQty: true, product: { select: { salePriceLkr: true } } },
    });
    return NextResponse.json({ offers: offers.map(({ product, ...row }) => ({
      ...row, unitPriceLkr: product.salePriceLkr,
    })) }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch {
    return NextResponse.json({ error: 'Catalog temporarily unavailable' }, { status: 503 });
  }
}
