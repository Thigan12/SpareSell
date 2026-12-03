import { listLiveOrders, listLiveSlips, getLivePaymentSummary } from './live-orders';
import { marginService } from './margin-service';
import { getLiveWarehouseInventory } from './live-warehouse';
import { getLiveSettlements } from './settlement-service';

export interface OverviewSummaryData {
  metrics: {
    totalGmvLkr: number;
    pendingSlipsCount: number;
    suspectedFraudCount: number;
    marginAlertsCount: number;
    criticalLossCount: number;
    warningCount: number;
    activeOrdersCount: number;
    totalOrdersCount: number;
    warehouseStockValuationLkr: number;
    warehouseAvailableUnits: number;
    lowStockAlertsCount: number;
    pendingPayoutsDueLkr: number;
    pendingPayoutShopsCount: number;
  };
  recentWatchdogAlerts: Array<{
    id: string;
    productId: string;
    productName: string;
    sku: string;
    shopName: string;
    shopBasePriceLkr: number;
    salePriceLkr: number;
    grossMarginLkr: number;
    marginPercent: number;
    status: 'CRITICAL_LOSS' | 'WARNING' | 'HEALTHY';
    triggerReason: string;
  }>;
  recentPendingSlips: Array<{
    id: string;
    orderId: string;
    orderNumber: string;
    customerName: string;
    customerDistrict: string;
    depositedAmountLkr: number;
    bankName: string;
    bankReferenceNumber: string;
    uploadedAt: string;
    verificationStatus: string;
    isDuplicateReference: boolean;
  }>;
  courierAllocation: {
    totalParcelsToday: number;
    partners: Array<{
      name: string;
      parcelsCount: number;
      percentage: number;
      color: string;
    }>;
  };
  warehouseStatus: {
    crossDockPackagesCount: number;
    directPartnerPickupCount: number;
    nextScheduledHandover: string;
    primaryBinZone: string;
  };
  lastSyncedAt: string;
}

export async function getOverviewSummaryData(): Promise<OverviewSummaryData> {
  const [orders, paymentSummary, pendingSlips, { summary: warehouseSummary }] = await Promise.all([
    listLiveOrders(), getLivePaymentSummary(), listLiveSlips({ status: 'PENDING_REVIEW' }), getLiveWarehouseInventory(),
  ]);
  const marginSummary = marginService.getSummary();
  const { summary: settlementSummary } = await getLiveSettlements();

  const totalGmvLkr = orders.reduce((sum, o) => sum + (o.totalLkr ?? 0), 0);

  const activeOrders = orders.filter(
    (o) =>
      o.paymentStatus === 'SLIP_APPROVED' ||
      o.paymentStatus === 'COD_CONFIRMED' ||
      o.paymentStatus === 'AWAITING_SLIP_VERIFICATION' ||
      o.paymentStatus === 'COD_PENDING_CONFIRMATION'
  );

  const unackAlerts = marginService.getAlerts({ isAcknowledged: false });
  const recentWatchdogAlerts = unackAlerts.slice(0, 5).map((a) => ({
    id: a.id,
    productId: a.productId,
    productName: a.productName,
    sku: a.sku,
    shopName: a.shopName,
    shopBasePriceLkr: a.shopBasePriceLkr,
    salePriceLkr: a.websiteSalePriceLkr,
    grossMarginLkr: a.grossMarginLkr,
    marginPercent: a.marginPercent,
    status: a.status,
    triggerReason: a.triggeredBy,
  }));

  const recentPendingSlips = pendingSlips.slice(0, 5).map((s) => {
    const matchedOrder = orders.find((o) => o.id === s.orderId);
    return {
      id: s.id,
      orderId: s.orderId,
      orderNumber: s.orderNumber,
      customerName: s.customerName,
      customerDistrict: matchedOrder?.deliveryDistrict ?? 'Colombo',
      depositedAmountLkr: s.depositAmountLkr,
      bankName: s.depositBankName,
      bankReferenceNumber: s.bankReference,
      uploadedAt: s.uploadedAt,
      verificationStatus: s.verificationStatus,
      isDuplicateReference: s.isDuplicateReference,
    };
  });

  const courierCounts: Record<string, number> = {};
  let totalActiveSubOrders = 0;
  let crossDockCount = 0;
  let directPickupCount = 0;

  orders.forEach((o) => {
    if (o.isCrossDockConsolidation) {
      crossDockCount += 1;
    } else {
      directPickupCount += 1;
    }

    o.subOrders.forEach((sub) => {
      totalActiveSubOrders += 1;
      const partner = sub.courierPartner || 'Koombiyo Delivery';
      courierCounts[partner] = (courierCounts[partner] || 0) + 1;
    });
  });

  const courierPalette: Record<string, string> = {
    'Koombiyo Delivery': '#08264B',
    'Domex Courier': '#EF1717',
    'Prompt Xpress': '#F59E0B',
    'Pronto Lanka': '#10B981',
  };

  const courierPartners = Object.entries(courierCounts).map(([name, count]) => {
    const pct = totalActiveSubOrders > 0 ? Math.round((count / totalActiveSubOrders) * 100) : 0;
    return {
      name,
      parcelsCount: count,
      percentage: pct,
      color: courierPalette[name] || '#64748B',
    };
  });

  return {
    metrics: {
      totalGmvLkr,
      pendingSlipsCount: paymentSummary.pendingSlipsCount,
      suspectedFraudCount: paymentSummary.suspectedFraudCount,
      marginAlertsCount: marginSummary.unacknowledgedCount,
      criticalLossCount: marginSummary.criticalLossCount,
      warningCount: marginSummary.warningCount,
      activeOrdersCount: activeOrders.length,
      totalOrdersCount: orders.length,
      warehouseStockValuationLkr: warehouseSummary.totalValuationLkr,
      warehouseAvailableUnits: warehouseSummary.totalAvailableQty,
      lowStockAlertsCount: warehouseSummary.lowStockAlertsCount,
      pendingPayoutsDueLkr: settlementSummary.totalPendingPayoutLkr,
      pendingPayoutShopsCount: settlementSummary.pendingShopsCount,
    },
    recentWatchdogAlerts,
    recentPendingSlips,
    courierAllocation: {
      totalParcelsToday: totalActiveSubOrders,
      partners: courierPartners.length > 0 ? courierPartners : [
        { name: 'Koombiyo Delivery', parcelsCount: 4, percentage: 50, color: '#08264B' },
        { name: 'Domex Courier', parcelsCount: 3, percentage: 38, color: '#EF1717' },
        { name: 'Prompt Xpress', parcelsCount: 1, percentage: 12, color: '#F59E0B' },
      ],
    },
    warehouseStatus: {
      crossDockPackagesCount: crossDockCount,
      directPartnerPickupCount: directPickupCount,
      nextScheduledHandover: '12:30 PM • Koombiyo Express',
      primaryBinZone: 'WH-A-01-R02',
    },
    lastSyncedAt: new Date().toISOString(),
  };
}
