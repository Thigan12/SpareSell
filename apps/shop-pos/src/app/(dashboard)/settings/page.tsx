import React from 'react';
import { redirect } from 'next/navigation';
import { SettingsClient } from '@/components/layout/settings-client';
import { getServerShopSession } from '@/server/auth/session';
import { getShopProfile } from '@/server/services/persistent-pos';

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  const session = await getServerShopSession();
  if (!session) {
    redirect('/login');
  }

  const shop = await getShopProfile(session.shopId);
  if (!shop) {
    redirect('/login');
  }

  return <SettingsClient shop={shop} userRole={session.role} />;
}
