import { NextRequest, NextResponse } from 'next/server';
import { authenticateAdminApi } from '@/server/auth/api-auth';
import { orderPaymentStore } from '@/server/services/order-payment-store';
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
    const { action, rejectionReason, rejectionNotes } = body;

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
      const result = orderPaymentStore.approveBankSlip(
        id,
        auth.user,
        ipAddress
      );
      return NextResponse.json({
        success: true,
        message: `Bank slip for ${result.order.orderNumber} approved successfully. Stock released.`,
        ...result,
      });
    } else {
      if (!rejectionReason) {
        return NextResponse.json(
          { error: 'Mandatory rejectionReason is required when rejecting slip' },
          { status: 400 }
        );
      }

      const result = orderPaymentStore.rejectBankSlip(
        id,
        rejectionReason as BankSlipRejectionReason,
        rejectionNotes || 'Bank slip could not be verified.',
        auth.user,
        ipAddress
      );

      return NextResponse.json({
        success: true,
        message: `Bank slip rejected. Customer notified with re-upload link.`,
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
