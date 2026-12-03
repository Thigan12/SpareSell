import * as React from 'react';
import { requireAdminSession } from '@/server/auth/session';
import { OverviewDashboardClient } from '@/components/overview/overview-dashboard-client';
import { getOverviewSummaryData } from '@/server/services/overview-summary-service';

interface OverviewPageProps {
  searchParams?: Promise<{
    forbidden?: string;
    role?: string;
    target?: string;
  }>;
}

export default async function OverviewPage({ searchParams }: OverviewPageProps) {
  const session = await requireAdminSession();
  const params = searchParams ? await searchParams : {};
  const initialData = await getOverviewSummaryData();

  return (
    <OverviewDashboardClient
      user={session}
      initialData={initialData}
      forbiddenTarget={params.forbidden === '1' ? params.target : undefined}
      forbiddenRole={params.forbidden === '1' ? params.role : undefined}
    />
  );
}
