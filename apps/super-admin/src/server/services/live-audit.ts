import { Prisma, prisma } from '@sparesell/database';
import type { SuperAdminAuditLog, SuperAdminSessionUser } from '@sparesell/shared';

export async function recordLiveAudit(
  tx: Prisma.TransactionClient,
  actor: SuperAdminSessionUser,
  details: Pick<SuperAdminAuditLog, 'action' | 'entityType' | 'entityId' | 'summary' | 'ipAddress'>,
  diffJson?: Prisma.InputJsonValue
) {
  const account = await tx.superAdminUser.findUnique({ where: { email: actor.email }, select: { id: true } });
  if (!account) throw new Error('Staff account must be provisioned in PostgreSQL');
  return tx.superAdminAuditLog.create({ data: {
    ...details, actorId: account.id, actorName: actor.name, actorRole: actor.role, diffJson,
  } });
}

export async function listLiveAudit(filters: {
  action?: string; entityType?: string; actorId?: string; search?: string; limit?: number; offset?: number;
}) {
  const search = filters.search?.trim().slice(0, 150);
  const where: Prisma.SuperAdminAuditLogWhereInput = {
    action: filters.action, entityType: filters.entityType, actorId: filters.actorId,
    OR: search ? [
      { actorName: { contains: search, mode: 'insensitive' } },
      { summary: { contains: search, mode: 'insensitive' } },
      { entityId: { contains: search, mode: 'insensitive' } },
    ] : undefined,
  };
  const limit = Number.isInteger(filters.limit) ? Math.min(100, Math.max(1, filters.limit!)) : 50;
  const offset = Number.isInteger(filters.offset) ? Math.max(0, filters.offset!) : 0;
  const [rows, total] = await Promise.all([
    prisma.superAdminAuditLog.findMany({ where, orderBy: [{ timestamp: 'desc' }, { id: 'desc' }], take: limit, skip: offset }),
    prisma.superAdminAuditLog.count({ where }),
  ]);
  const logs: SuperAdminAuditLog[] = rows.map((row) => ({
    ...row, timestamp: row.timestamp.toISOString(), ipAddress: row.ipAddress ?? undefined,
    action: row.action as SuperAdminAuditLog['action'],
    entityType: row.entityType as SuperAdminAuditLog['entityType'],
    diff: row.diffJson as SuperAdminAuditLog['diff'],
  }));
  return { logs, total };
}
