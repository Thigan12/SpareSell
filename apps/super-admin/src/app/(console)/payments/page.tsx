import * as React from 'react';
import { requireRole } from '@/server/auth/session';
import { orderPaymentStore } from '@/server/services/order-payment-store';
import { PaymentVerificationClient } from '@/components/payments/payment-verification-client';

export default async function PaymentsPage() {
  await requireRole(['SUPER_ADMIN', 'FINANCE_AUDITOR']);

  const slips = orderPaymentStore.getAllSlips();
  const orders = orderPaymentStore.getAllOrders();
  const summary = orderPaymentStore.getPaymentSummary();

  return (
    <PaymentVerificationClient
      initialSlips={slips}
      initialOrders={orders}
      initialSummary={summary}
    />
  );
}
