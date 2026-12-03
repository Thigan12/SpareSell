import { createHmac } from 'node:crypto';
import { Prisma, prisma } from '@sparesell/database';
import type { SuperAdminSessionUser } from '@sparesell/shared';
import { ADMIN_SESSION_SECRET } from '../auth/session';

export interface PartnerShopSettlement {
  id: string;
  shopId: string;
  shopName: string;
  city: string;
  bankName: string;
  bankCode: string;
  branchName: string;
  branchCode: string;
  bankAccountNumber: string;
  fulfilledOrdersCount: number;
  grossBasePayoutLkr: number;
  returnsDeductionsLkr: number;
  netPayoutLkr: number;
  status: 'PENDING_PAYOUT' | 'PAID' | 'ON_HOLD';
  lastPayoutDate?: string;
}

const include = { shop: true } satisfies Prisma.PartnerShopSettlementInclude;
type SettlementRow = Prisma.PartnerShopSettlementGetPayload<{ include: typeof include }>;

function settlementView(row: SettlementRow): PartnerShopSettlement {
  return {
    id: row.id, shopId: row.shopId, shopName: row.shop.name, city: row.shop.city,
    bankName: row.shop.bankName, bankCode: '', branchName: '', branchCode: row.shop.bankBranchCode ?? '',
    bankAccountNumber: row.shop.bankAccountNumber,
    grossBasePayoutLkr: row.grossBasePayoutLkr, returnsDeductionsLkr: row.returnDeductionsLkr,
    netPayoutLkr: row.netPayoutLkr, fulfilledOrdersCount: row.fulfilledOrdersCount,
    status: row.status === 'SETTLED' || row.status === 'PAID' ? 'PAID' :
      row.status === 'PENDING_PAYOUT' ? 'PENDING_PAYOUT' : 'ON_HOLD',
    lastPayoutDate: row.settledAt?.toISOString(),
  };
}

export async function getLiveSettlements() {
  const rows = await prisma.partnerShopSettlement.findMany({ include, orderBy: { createdAt: 'desc' } });
  const pending = rows.filter((row) => row.status === 'PENDING_PAYOUT');
  return {
    settlements: rows.map(settlementView),
    summary: {
      totalPendingPayoutLkr: pending.reduce((sum, row) => sum + row.netPayoutLkr, 0),
      totalGrossPayoutLkr: rows.reduce((sum, row) => sum + row.grossBasePayoutLkr, 0),
      totalDeductionsLkr: rows.reduce((sum, row) => sum + row.returnDeductionsLkr, 0),
      totalFulfilledOrdersCount: rows.reduce((sum, row) => sum + row.fulfilledOrdersCount, 0),
      pendingShopsCount: new Set(pending.map((row) => row.shopId)).size,
    },
  };
}

function signature(rows: SettlementRow[]): string {
  const contents = rows.map((row) => [
    row.id, row.netPayoutLkr, row.shop.bankAccountName, row.shop.bankAccountNumber,
    row.shop.bankName, row.shop.bankBranchCode,
  ]);
  return createHmac('sha256', ADMIN_SESSION_SECRET).update(JSON.stringify(contents)).digest('hex').slice(0, 24);
}

const pendingQuery = { where: { status: 'PENDING_PAYOUT' }, include, orderBy: { id: 'asc' } } satisfies Prisma.PartnerShopSettlementFindManyArgs;

export async function exportLiveSettlements() {
  const rows = await prisma.partnerShopSettlement.findMany(pendingQuery);
  const batchId = signature(rows);
  const quote = (value: string) => `"${value.replaceAll('"', '""')}"`;
  const headers = 'BeneficiaryName,BankName,BranchCode,AccountNumber,AmountLKR,PaymentReference,Narration';
  const lines = rows.map((row, index) => [
    quote(row.shop.bankAccountName), quote(row.shop.bankName), quote(row.shop.bankBranchCode ?? ''),
    quote(row.shop.bankAccountNumber), row.netPayoutLkr, `SP-PAY-${batchId}-${index + 1}`,
    quote(`SpareSell Settlement ${row.shop.code}`),
  ].join(','));
  return {
    batchId, csvContent: [headers, ...lines].join('\r\n'), recordsCount: rows.length,
    totalAmountLkr: rows.reduce((sum, row) => sum + row.netPayoutLkr, 0),
    fileName: `sparesell_settlement_batch_${batchId}.csv`,
  };
}

export async function confirmLiveSettlements(batchId: string, bankReference: string, actor: SuperAdminSessionUser, ipAddress?: string) {
  return prisma.$transaction(async (tx) => {
    const rows = await tx.partnerShopSettlement.findMany(pendingQuery);
    if (!rows.length || signature(rows) !== batchId) {
      throw new Error('The pending settlements changed. Export the current batch to reconcile.');
    }
    if (await tx.partnerShopSettlement.count({ where: { paymentReference: bankReference } })) {
      throw new Error('This bank confirmation reference has already been recorded');
    }
    const account = await tx.superAdminUser.findUnique({ where: { email: actor.email }, select: { id: true } });
    if (!account) throw new Error('Staff account must be provisioned in PostgreSQL');
    const result = await tx.partnerShopSettlement.updateMany({
      where: { id: { in: rows.map((row) => row.id) }, status: 'PENDING_PAYOUT' },
      data: { status: 'SETTLED', paymentReference: bankReference, settledAt: new Date() },
    });
    if (result.count !== rows.length) throw new Error('Settlement batch changed during confirmation');
    const totalPaidLkr = rows.reduce((sum, row) => sum + row.netPayoutLkr, 0);
    await tx.superAdminAuditLog.create({ data: {
      actorId: account.id, actorName: actor.name, actorRole: actor.role, action: 'SYSTEM_SETTINGS_UPDATE',
      entityType: 'SETTINGS', entityId: batchId,
      summary: `Recorded bank transfer ${bankReference} for ${result.count} settlements`, ipAddress,
    } });
    return { success: true, settledCount: result.count, totalPaidLkr };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}
