import type {
  AuditFieldDiff,
  SuperAdminAuditAction,
  SuperAdminAuditLog,
  SuperAdminEntityType,
  SuperAdminSessionUser,
} from '@sparesell/shared';

// Initial audit log events representing recent system activity
const INITIAL_AUDIT_LOGS: SuperAdminAuditLog[] = [
  {
    id: 'aud-2026-001',
    timestamp: '2026-11-28T09:15:22.000Z',
    actorId: 'usr-admin-anura',
    actorName: 'Anura Jayasinghe',
    actorRole: 'SUPER_ADMIN',
    action: 'SYSTEM_SETTINGS_UPDATE',
    entityType: 'SETTINGS',
    entityId: 'sett-global',
    summary: 'Updated Sri Lanka Courier Western Province delivery SLA buffer to 24 hours',
    ipAddress: '124.43.12.89',
    diff: {
      wpDeliverySlaHours: { before: 36, after: 24 },
    },
  },
  {
    id: 'aud-2026-002',
    timestamp: '2026-11-28T09:40:10.000Z',
    actorId: 'usr-curator-dilshan',
    actorName: 'Dilshan Silva',
    actorRole: 'CATALOG_CURATOR',
    action: 'CATALOG_PRICE_CHANGE',
    entityType: 'CATALOG',
    entityId: 'prod-denso-oil-01',
    summary: 'Adjusted website retail price for Denso Oil Filter Toyota to LKR 2,450 to maintain 18% margin',
    ipAddress: '124.43.15.201',
    diff: {
      salePriceLkr: { before: 2200, after: 2450 },
      marginPercent: { before: 8.5, after: 18.2 },
    },
  },
  {
    id: 'aud-2026-003',
    timestamp: '2026-11-28T10:05:44.000Z',
    actorId: 'usr-finance-sachini',
    actorName: 'Sachini Gamage',
    actorRole: 'FINANCE_AUDITOR',
    action: 'BANK_SLIP_APPROVE',
    entityType: 'PAYMENT',
    entityId: 'slip-ord-8891',
    summary: 'Approved Commercial Bank deposit slip for Order ORD-2026-8891 (LKR 28,450)',
    ipAddress: '124.43.18.11',
    diff: {
      verificationStatus: { before: 'PENDING_REVIEW', after: 'APPROVED' },
      paymentStatus: { before: 'AWAITING_SLIP_VERIFICATION', after: 'SLIP_APPROVED' },
    },
  },
  {
    id: 'aud-2026-004',
    timestamp: '2026-11-28T10:15:30.000Z',
    actorId: 'usr-finance-sachini',
    actorName: 'Sachini Gamage',
    actorRole: 'FINANCE_AUDITOR',
    action: 'BANK_SLIP_REJECT',
    entityType: 'PAYMENT',
    entityId: 'slip-fraud-01',
    summary: 'Rejected fraudulent deposit slip with duplicate bank reference BND-20261128-4491',
    ipAddress: '124.43.18.11',
    diff: {
      verificationStatus: { before: 'PENDING_REVIEW', after: 'REJECTED' },
      rejectionReason: { before: null, after: 'DUPLICATE_BANK_REFERENCE' },
    },
  },
  {
    id: 'aud-2026-005',
    timestamp: '2026-11-28T10:22:18.000Z',
    actorId: 'usr-admin-anura',
    actorName: 'Anura Jayasinghe',
    actorRole: 'SUPER_ADMIN',
    action: 'MARGIN_ALERT_RESOLVE',
    entityType: 'MARGIN_ALERT',
    entityId: 'alert-001',
    summary: 'Auto-adjusted sale price to protect 18% gross margin following partner restock price hike',
    ipAddress: '124.43.12.89',
    diff: {
      resolutionAction: { before: 'UNRESOLVED', after: 'AUTO_ADJUST_PRICE' },
      salePriceLkr: { before: 2200, after: 2470 },
    },
  },
  {
    id: 'aud-2026-006',
    timestamp: '2026-11-28T10:28:45.000Z',
    actorId: 'usr-finance-sachini',
    actorName: 'Sachini Gamage',
    actorRole: 'FINANCE_AUDITOR',
    action: 'COD_ORDER_CONFIRM',
    entityType: 'ORDER',
    entityId: 'ord-2026-9044',
    summary: 'Confirmed Cash On Delivery order via customer phone verification (+94 77 889 0012)',
    ipAddress: '124.43.18.11',
    diff: {
      codStatus: { before: 'PENDING_CALL', after: 'VERIFIED_READY_TO_DISPATCH' },
    },
  },
  {
    id: 'aud-2026-007',
    timestamp: '2026-11-28T10:30:15.000Z',
    actorId: 'usr-warehouse-rohan',
    actorName: 'Rohan Bandara',
    actorRole: 'WAREHOUSE_DISPATCHER',
    action: 'DISPATCH_MANIFEST_CREATE',
    entityType: 'WAREHOUSE',
    entityId: 'mfst-kmb-20261128-01',
    summary: 'Generated Koombiyo Courier handover manifest for 14 central warehouse packages',
    ipAddress: '192.168.10.45',
    diff: {
      status: { before: 'PREPARING', after: 'DISPATCHED_TO_COURIER' },
      parcelsCount: { before: 0, after: 14 },
    },
  },
  {
    id: 'aud-2026-008',
    timestamp: '2026-11-28T10:45:00.000Z',
    actorId: 'usr-warehouse-rohan',
    actorName: 'Rohan Bandara',
    actorRole: 'WAREHOUSE_DISPATCHER',
    action: 'WAREHOUSE_STOCK_ADJUST',
    entityType: 'WAREHOUSE',
    entityId: 'wh-item-001',
    summary: 'Cycle count inventory adjustment: +5 units received from importer consignment',
    ipAddress: '192.168.10.45',
    diff: {
      onHandQty: { before: 40, after: 45 },
      reason: { before: null, after: 'Cycle count physical audit verification' },
    },
  },
  {
    id: 'aud-2026-009',
    timestamp: '2026-11-28T11:02:11.000Z',
    actorId: 'usr-warehouse-rohan',
    actorName: 'Rohan Bandara',
    actorRole: 'WAREHOUSE_DISPATCHER',
    action: 'WAREHOUSE_BIN_REASSIGN',
    entityType: 'WAREHOUSE',
    entityId: 'wh-item-002',
    summary: 'Reassigned Brembo Brake Pads from Overflow Bin to Fast-Pick Bin WH-A-01-R02-S1-B04',
    ipAddress: '192.168.10.45',
    diff: {
      binLocation: { before: 'WH-OVR-01', after: 'WH-A-01-R02-S1-B04' },
    },
  },
  {
    id: 'aud-2026-010',
    timestamp: '2026-11-28T11:20:00.000Z',
    actorId: 'usr-curator-dilshan',
    actorName: 'Dilshan Silva',
    actorRole: 'CATALOG_CURATOR',
    action: 'CATALOG_DISCOUNT_CHANGE',
    entityType: 'CATALOG',
    entityId: 'prod-amaron-bat-04',
    summary: 'Applied 8% promo discount for Amaron Hi-Life Maintenance Free Battery',
    ipAddress: '124.43.15.201',
    diff: {
      discountType: { before: 'NONE', after: 'PERCENTAGE' },
      discountValue: { before: 0, after: 8 },
    },
  },
  {
    id: 'aud-2026-011',
    timestamp: '2026-11-28T11:35:40.000Z',
    actorId: 'usr-curator-dilshan',
    actorName: 'Dilshan Silva',
    actorRole: 'CATALOG_CURATOR',
    action: 'CATALOG_PUBLISH_TOGGLE',
    entityType: 'CATALOG',
    entityId: 'prod-amaron-bat-04',
    summary: 'Published Amaron Hi-Life Battery to SpareSell live marketplace',
    ipAddress: '124.43.15.201',
    diff: {
      isPublished: { before: false, after: true },
    },
  },
  {
    id: 'aud-2026-012',
    timestamp: '2026-11-28T11:50:00.000Z',
    actorId: 'usr-admin-anura',
    actorName: 'Anura Jayasinghe',
    actorRole: 'SUPER_ADMIN',
    action: 'AUTH_LOGIN',
    entityType: 'USER',
    entityId: 'usr-admin-anura',
    summary: 'Successful console login via MFA verified IP',
    ipAddress: '124.43.12.89',
  },
];

class SuperAdminAuditService {
  private logs: SuperAdminAuditLog[] = [...INITIAL_AUDIT_LOGS];

  /**
   * Automatically compute shallow field-level differences between two state snapshots
   */
  public computeFieldDiff(
    before: Record<string, unknown>,
    after: Record<string, unknown>
  ): Record<string, AuditFieldDiff> {
    const diff: Record<string, AuditFieldDiff> = {};
    const allKeys = new Set([...Object.keys(before), ...Object.keys(after)]);

    for (const key of allKeys) {
      const bVal = before[key];
      const aVal = after[key];
      if (JSON.stringify(bVal) !== JSON.stringify(aVal)) {
        diff[key] = { before: bVal, after: aVal };
      }
    }
    return diff;
  }

  /**
   * Record a new audit log entry in the immutable log sequence
   */
  public recordLog(input: {
    actor: SuperAdminSessionUser;
    action: SuperAdminAuditAction;
    entityType: SuperAdminEntityType;
    entityId: string;
    summary: string;
    ipAddress?: string;
    diff?: Record<string, AuditFieldDiff>;
  }): SuperAdminAuditLog {
    const entry: SuperAdminAuditLog = {
      id: `aud-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
      timestamp: new Date().toISOString(),
      actorId: input.actor.userId,
      actorName: input.actor.name,
      actorRole: input.actor.role,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      summary: input.summary,
      ipAddress: input.ipAddress ?? '127.0.0.1',
      diff: input.diff,
    };

    // Prepend to top of logs (latest first)
    this.logs.unshift(entry);
    return entry;
  }

  /**
   * Query and filter audit logs with pagination and search
   */
  public queryLogs(filters?: {
    action?: SuperAdminAuditAction;
    entityType?: SuperAdminEntityType;
    actorId?: string;
    search?: string;
    limit?: number;
    offset?: number;
  }): { logs: SuperAdminAuditLog[]; total: number } {
    let result = [...this.logs];

    if (filters?.action) {
      result = result.filter((l) => l.action === filters.action);
    }
    if (filters?.entityType) {
      result = result.filter((l) => l.entityType === filters.entityType);
    }
    if (filters?.actorId) {
      result = result.filter((l) => l.actorId === filters.actorId);
    }
    if (filters?.search) {
      const q = filters.search.trim().toLowerCase();
      result = result.filter(
        (l) =>
          l.summary.toLowerCase().includes(q) ||
          l.actorName.toLowerCase().includes(q) ||
          l.entityId.toLowerCase().includes(q) ||
          l.action.toLowerCase().includes(q)
      );
    }

    const total = result.length;
    const offset = filters?.offset ?? 0;
    const limit = filters?.limit ?? 50;
    const paginated = result.slice(offset, offset + limit);

    return { logs: paginated, total };
  }
}

export const auditService = new SuperAdminAuditService();
