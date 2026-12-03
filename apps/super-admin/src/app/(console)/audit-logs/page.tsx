import * as React from 'react';
import { requireRole } from '@/server/auth/session';
import { listLiveAudit } from '@/server/services/live-audit';
import { AuditTrailClient } from '@/components/audit/audit-trail-client';

export default async function AuditLogsPage() {
  await requireRole(['SUPER_ADMIN', 'FINANCE_AUDITOR']);

  const { logs, total } = await listLiveAudit({ limit: 50 });

  return <AuditTrailClient initialLogs={logs} totalLogs={total} />;
}
