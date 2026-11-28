import * as React from 'react';
import { requireRole } from '@/server/auth/session';
import { auditService } from '@/server/services/audit-service';
import { AuditTrailClient } from '@/components/audit/audit-trail-client';

export default async function AuditLogsPage() {
  await requireRole(['SUPER_ADMIN', 'FINANCE_AUDITOR']);

  const { logs, total } = auditService.queryLogs({ limit: 50 });

  return <AuditTrailClient initialLogs={logs} totalLogs={total} />;
}
