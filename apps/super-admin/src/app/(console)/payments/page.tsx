import * as React from 'react';
import { requireRole } from '@/server/auth/session';
import { listLiveSlips, listLiveOrders, getLivePaymentSummary } from '@/server/services/live-orders';
import { PaymentVerificationClient } from '@/components/payments/payment-verification-client';

export default async function PaymentsPage() {
  await requireRole(['SUPER_ADMIN', 'FINANCE_AUDITOR']);

  const [slips, orders, summary] = await Promise.all([listLiveSlips(), listLiveOrders(), getLivePaymentSummary()]);

  return (
    <PaymentVerificationClient
      initialSlips={slips}
      initialOrders={orders}
      initialSummary={summary}
    />
  );
}
