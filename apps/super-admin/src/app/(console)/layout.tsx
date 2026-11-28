import * as React from 'react';
import { redirect } from 'next/navigation';
import { getCurrentAdminSession } from '@/server/auth/session';
import { AdminShell } from '@/components/layout/admin-shell';

export default async function ConsoleLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getCurrentAdminSession();
  if (!session) {
    redirect('/login');
  }

  return <AdminShell user={session}>{children}</AdminShell>;
}
