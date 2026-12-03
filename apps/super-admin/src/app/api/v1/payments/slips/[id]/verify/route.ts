import { NextRequest, NextResponse } from 'next/server';
import { authenticateAdminApi } from '@/server/auth/api-auth';
import { verifyLiveSlip } from '@/server/services/live-orders';
import type { BankSlipRejectionReason } from '@sparesell/shared';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = authenticateAdminApi(request, [
    'SUPER_ADMIN',
    'FINANCE_AUDITOR',
  ]);
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  const { id } = await params;

  try {
    const body = await request.json();
    const { action, rejectionReason, rejectionNotes, confirmedAmount } = body;

    if (!action || !['APPROVE', 'REJECT'].includes(action)) {
      return NextResponse.json(
        { error: 'Action must be APPROVE or REJECT' },
        { status: 400 }
      );
    }

    const ipAddress =
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      '127.0.0.1';

    if (action === 'APPROVE') {
      if (!Number.isInteger(confirmedAmount) || confirmedAmount <= 0) {
        return NextResponse.json({ error: 'Enter the amount verified in the bank account' }, { status: 400 });
      }
      const result = await verifyLiveSlip(id, 'APPROVE', auth.user, ipAddress, undefined, undefined, confirmedAmount);
      return NextResponse.json({
        success: true,
        message: `Bank slip for ${result.order.orderNumber} approved and routed to the partner shop.`,
        ...result,
      });
    } else {
      if (!rejectionReason) {
        return NextResponse.json(
          { error: 'Mandatory rejectionReason is required when rejecting slip' },
          { status: 400 }
        );
      }

      const result = await verifyLiveSlip(id, 'REJECT', auth.user, ipAddress,
        rejectionReason as BankSlipRejectionReason,
        typeof rejectionNotes === 'string' ? rejectionNotes.slice(0, 1000) : undefined);

      return NextResponse.json({
        success: true,
        message: `Bank slip rejected and stock reservation released.`,
        ...result,
      });
    }
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message || 'Verification failed' },
      { status: 400 }
    );
  }
}
