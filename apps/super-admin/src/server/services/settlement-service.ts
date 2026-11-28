import type { SuperAdminSessionUser } from '@sparesell/shared';
import { auditService } from './audit-service';

export interface PartnerShopSettlement {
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

const INITIAL_SETTLEMENTS: PartnerShopSettlement[] = [
  {
    shopId: 'SHP-01',
    shopName: 'Colombo Genuine Motors',
    city: 'Pettah, Colombo 11',
    bankName: 'Commercial Bank of Ceylon',
    bankCode: '7056',
    branchName: 'Pettah Main Branch',
    branchCode: '032',
    bankAccountNumber: '1000492811',
    fulfilledOrdersCount: 12,
    grossBasePayoutLkr: 148500,
    returnsDeductionsLkr: 4800,
    netPayoutLkr: 143700,
    status: 'PENDING_PAYOUT',
    lastPayoutDate: '2026-11-15T00:00:00.000Z',
  },
  {
    shopId: 'SHP-02',
    shopName: 'Jaffna Auto Spares',
    city: 'Hospital Road, Jaffna',
    bankName: 'Bank of Ceylon',
    bankCode: '7010',
    branchName: 'Jaffna City Branch',
    branchCode: '074',
    bankAccountNumber: '0048192300',
    fulfilledOrdersCount: 6,
    grossBasePayoutLkr: 84200,
    returnsDeductionsLkr: 0,
    netPayoutLkr: 84200,
    status: 'PENDING_PAYOUT',
    lastPayoutDate: '2026-11-15T00:00:00.000Z',
  },
  {
    shopId: 'SHP-03',
    shopName: 'Kandy Auto Spares',
    city: 'William Gopallawa Mw, Kandy',
    bankName: 'Hatton National Bank',
    bankCode: '7083',
    branchName: 'Kandy Branch',
    branchCode: '018',
    bankAccountNumber: '0180293811',
    fulfilledOrdersCount: 8,
    grossBasePayoutLkr: 96800,
    returnsDeductionsLkr: 3200,
    netPayoutLkr: 93600,
    status: 'PENDING_PAYOUT',
    lastPayoutDate: '2026-11-15T00:00:00.000Z',
  },
];

class SettlementService {
  private settlements: PartnerShopSettlement[] = [...INITIAL_SETTLEMENTS];

  public getAllSettlements(): PartnerShopSettlement[] {
    return [...this.settlements];
  }

  public getSettlementSummary(): {
    totalPendingPayoutLkr: number;
    totalGrossPayoutLkr: number;
    totalDeductionsLkr: number;
    totalFulfilledOrdersCount: number;
    pendingShopsCount: number;
  } {
    const totalPendingPayoutLkr = this.settlements
      .filter((s) => s.status === 'PENDING_PAYOUT')
      .reduce((sum, s) => sum + s.netPayoutLkr, 0);

    const totalGrossPayoutLkr = this.settlements.reduce(
      (sum, s) => sum + s.grossBasePayoutLkr,
      0
    );
    const totalDeductionsLkr = this.settlements.reduce(
      (sum, s) => sum + s.returnsDeductionsLkr,
      0
    );
    const totalFulfilledOrdersCount = this.settlements.reduce(
      (sum, s) => sum + s.fulfilledOrdersCount,
      0
    );
    const pendingShopsCount = this.settlements.filter(
      (s) => s.status === 'PENDING_PAYOUT'
    ).length;

    return {
      totalPendingPayoutLkr,
      totalGrossPayoutLkr,
      totalDeductionsLkr,
      totalFulfilledOrdersCount,
      pendingShopsCount,
    };
  }

  public generateCorporateBankCsv(): {
    csvContent: string;
    totalAmountLkr: number;
    recordsCount: number;
    fileName: string;
  } {
    const pending = this.settlements.filter((s) => s.status === 'PENDING_PAYOUT');
    const headers = [
      'BeneficiaryName',
      'BankCode',
      'BranchCode',
      'AccountNumber',
      'AmountLKR',
      'PaymentReference',
      'Narration',
    ];

    const rows = pending.map((s, idx) => {
      const ref = `SP-PAY-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${101 + idx}`;
      return [
        `"${s.shopName}"`,
        s.bankCode,
        s.branchCode,
        s.bankAccountNumber,
        s.netPayoutLkr,
        ref,
        `"SpareSell Fortnightly Settlement ${s.shopId}"`,
      ].join(',');
    });

    const csvContent = [headers.join(','), ...rows].join('\n');
    const totalAmountLkr = pending.reduce((sum, s) => sum + s.netPayoutLkr, 0);
    const fileName = `sparesell_settlement_batch_${Date.now()}.csv`;

    return {
      csvContent,
      totalAmountLkr,
      recordsCount: pending.length,
      fileName,
    };
  }

  public markBatchSettled(
    user: SuperAdminSessionUser,
    ipAddress?: string
  ): { success: boolean; settledCount: number; totalPaidLkr: number } {
    let settledCount = 0;
    let totalPaidLkr = 0;
    const now = new Date().toISOString();

    this.settlements.forEach((s) => {
      if (s.status === 'PENDING_PAYOUT') {
        s.status = 'PAID';
        s.lastPayoutDate = now;
        totalPaidLkr += s.netPayoutLkr;
        settledCount++;
      }
    });

    auditService.recordLog({
      actor: user,
      action: 'SYSTEM_SETTINGS_UPDATE',
      entityType: 'SETTINGS',
      entityId: 'settlement-batch',
      summary: `Executed corporate bank payout batch for ${settledCount} partner shops (Total: Rs. ${totalPaidLkr.toLocaleString()})`,
      ipAddress,
      diff: {
        totalPaidLkr: { before: 0, after: totalPaidLkr },
        settledCount: { before: 0, after: settledCount },
      },
    });

    return {
      success: true,
      settledCount,
      totalPaidLkr,
    };
  }
}

export const settlementService = new SettlementService();
