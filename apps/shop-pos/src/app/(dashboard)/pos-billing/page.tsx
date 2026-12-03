import React from 'react';
import { redirect } from 'next/navigation';
import { PosTerminalClient } from '@/components/pos/pos-terminal-client';
import { getServerShopSession } from '@/server/auth/session';
import {
  getShopProfile,
  listShopStock,
} from '@/server/services/persistent-pos';

export const dynamic = 'force-dynamic';

export default async function PosBillingPage() {
  const session = await getServerShopSession();
  if (!session) {
    redirect('/login');
  }

  const shop = await getShopProfile(session.shopId);
  const stock = await listShopStock(session.shopId, session.role);

  return (
    <PosTerminalClient
      shopId={session.shopId}
      shopName={session.shopName}
      userRole={session.role}
      defaultPrintFormat={shop?.defaultPrintFormat ?? 'THERMAL_80MM'}
      initialStock={stock}
    />
  );
}
