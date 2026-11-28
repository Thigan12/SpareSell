import type {
  MarginAlert,
  MarginAlertTrigger,
  MarginStatus,
  SuperAdminSessionUser,
} from '@sparesell/shared';
import { catalogStore } from './catalog-store';
import { auditService } from './audit-service';

export interface MarginSummary {
  totalAlerts: number;
  criticalLossCount: number;
  warningCount: number;
  unacknowledgedCount: number;
  healthyProductsCount: number;
}

export function calculateMarginMetrics(
  salePriceLkr: number,
  shopBasePriceLkr: number
): {
  grossMarginLkr: number;
  marginPercent: number;
  status: MarginStatus;
} {
  const grossMarginLkr = salePriceLkr - shopBasePriceLkr;
  const marginPercent =
    salePriceLkr > 0 ? (grossMarginLkr / salePriceLkr) * 100 : 0;

  let status: MarginStatus = 'HEALTHY';
  if (grossMarginLkr < 0 || marginPercent <= 0) {
    status = 'CRITICAL_LOSS';
  } else if (marginPercent < 8) {
    status = 'WARNING';
  } else {
    status = 'HEALTHY';
  }

  return {
    grossMarginLkr,
    marginPercent: Math.round(marginPercent * 100) / 100,
    status,
  };
}

const INITIAL_MARGIN_ALERTS: MarginAlert[] = [
  {
    id: 'alert-001',
    productId: 'prod-denso-oil-01',
    productName: 'Denso Oil Filter Toyota (1NZ-FE / 2NZ-FE)',
    sku: 'FLT-TOY-001',
    shopId: 'SHP-01',
    shopName: 'Colombo Genuine Motors',
    websiteSalePriceLkr: 2200,
    shopBasePriceLkr: 2400,
    grossMarginLkr: -200,
    marginPercent: -9.09,
    status: 'CRITICAL_LOSS',
    triggeredBy: 'BASE_PRICE_CHANGE',
    isAcknowledged: false,
    notes:
      'Restock batch arrived with supplier cost inflation. Partner raised base price to Rs. 2,400 while website retail is Rs. 2,200. Operating at a loss of Rs. 200 per unit.',
    createdAt: '2026-11-28T09:45:00.000Z',
  },
  {
    id: 'alert-002',
    productId: 'prod-brembo-pad-02',
    productName: 'Brembo Ceramic Front Brake Pads Set',
    sku: 'BRK-BREM-02',
    shopId: 'SHP-03',
    shopName: 'Kandy Auto Spares',
    websiteSalePriceLkr: 15000,
    shopBasePriceLkr: 14500,
    grossMarginLkr: 500,
    marginPercent: 3.33,
    status: 'WARNING',
    triggeredBy: 'ARRIVAL_PRICE_HIKE',
    isAcknowledged: false,
    notes:
      'New shipment arrived at Kandy Auto Spares with base price increase to Rs. 14,500. Margin compressed to 3.33% below safe 8% threshold.',
    createdAt: '2026-11-28T10:10:00.000Z',
  },
  {
    id: 'alert-003',
    productId: 'prod-amaron-bat-04',
    productName: 'Amaron Hi-Life Pro 40B20L Automotive Battery',
    sku: 'BAT-AMR-004',
    shopId: 'SHP-01',
    shopName: 'Colombo Genuine Motors',
    websiteSalePriceLkr: 24000,
    shopBasePriceLkr: 23500,
    grossMarginLkr: 500,
    marginPercent: 2.08,
    status: 'WARNING',
    triggeredBy: 'DISCOUNT_BREACH',
    isAcknowledged: false,
    notes:
      'Promotional flash sale discount reduced retail price dangerously close to partner base price (margin 2.08%).',
    createdAt: '2026-11-28T10:25:00.000Z',
  },
];

class MarginService {
  private alerts: MarginAlert[] = [...INITIAL_MARGIN_ALERTS];

  public getAlerts(filters?: {
    status?: MarginStatus;
    isAcknowledged?: boolean;
    search?: string;
  }): MarginAlert[] {
    let list = [...this.alerts];

    if (filters?.status) {
      list = list.filter((a) => a.status === filters.status);
    }

    if (filters?.isAcknowledged !== undefined) {
      list = list.filter((a) => a.isAcknowledged === filters.isAcknowledged);
    }

    if (filters?.search && filters.search.trim()) {
      const q = filters.search.trim().toLowerCase();
      list = list.filter(
        (a) =>
          a.productName.toLowerCase().includes(q) ||
          a.sku.toLowerCase().includes(q) ||
          a.shopName.toLowerCase().includes(q) ||
          (a.notes && a.notes.toLowerCase().includes(q))
      );
    }

    // Sort: unacknowledged critical loss first, then unacknowledged warnings, then most recent
    return list.sort((a, b) => {
      if (!a.isAcknowledged && b.isAcknowledged) return -1;
      if (a.isAcknowledged && !b.isAcknowledged) return 1;
      if (a.status === 'CRITICAL_LOSS' && b.status !== 'CRITICAL_LOSS') return -1;
      if (a.status !== 'CRITICAL_LOSS' && b.status === 'CRITICAL_LOSS') return 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }

  public getSummary(): MarginSummary {
    const totalAlerts = this.alerts.length;
    const criticalLossCount = this.alerts.filter(
      (a) => a.status === 'CRITICAL_LOSS' && !a.isAcknowledged
    ).length;
    const warningCount = this.alerts.filter(
      (a) => a.status === 'WARNING' && !a.isAcknowledged
    ).length;
    const unacknowledgedCount = this.alerts.filter((a) => !a.isAcknowledged).length;

    const allProducts = catalogStore.getAllProducts();
    const healthyProductsCount = allProducts.filter((p) => {
      const metrics = calculateMarginMetrics(p.salePriceLkr, p.primaryShopBasePriceLkr);
      return metrics.status === 'HEALTHY';
    }).length;

    return {
      totalAlerts,
      criticalLossCount,
      warningCount,
      unacknowledgedCount,
      healthyProductsCount,
    };
  }

  public resolveAlert(
    alertId: string,
    action: 'AUTO_ADJUST_PRICE' | 'SWITCH_SHOP' | 'UNPUBLISH' | 'ACKNOWLEDGE',
    params: {
      targetMarginPercent?: number;
      targetShopId?: string;
      notes?: string;
    },
    user: SuperAdminSessionUser,
    ipAddress?: string
  ): { success: boolean; alert: MarginAlert; message: string } {
    const alertIndex = this.alerts.findIndex((a) => a.id === alertId);
    if (alertIndex === -1) {
      throw new Error(`Margin alert ${alertId} not found`);
    }

    const alert = this.alerts[alertIndex]!;
    const product = catalogStore.getProductById(alert.productId);
    const now = new Date().toISOString();
    let message = '';

    if (action === 'AUTO_ADJUST_PRICE') {
      const targetMargin = params.targetMarginPercent ?? 18;
      // Formula: salePrice = shopBasePrice / (1 - targetMargin / 100)
      // Round up to nearest 50 LKR for clean Sri Lankan pricing
      const rawPrice = alert.shopBasePriceLkr / (1 - targetMargin / 100);
      const newSalePrice = Math.ceil(rawPrice / 50) * 50;

      if (product) {
        catalogStore.updateProduct(
          product.id,
          {
            salePriceLkr: newSalePrice,
            regularPriceLkr: Math.max(product.regularPriceLkr ?? newSalePrice, newSalePrice),
          },
          user
        );
      }

      const metrics = calculateMarginMetrics(newSalePrice, alert.shopBasePriceLkr);

      alert.websiteSalePriceLkr = newSalePrice;
      alert.grossMarginLkr = metrics.grossMarginLkr;
      alert.marginPercent = metrics.marginPercent;
      alert.status = metrics.status;
      alert.isAcknowledged = true;
      alert.resolvedAt = now;
      alert.resolvedBy = user.name;
      alert.notes = `${alert.notes ? alert.notes + ' | ' : ''}Auto-adjusted retail price to Rs. ${newSalePrice.toLocaleString()} to guarantee ${metrics.marginPercent}% gross margin.`;

      message = `Retail price adjusted to Rs. ${newSalePrice.toLocaleString()} (${metrics.marginPercent}% margin).`;
    } else if (action === 'SWITCH_SHOP') {
      if (!product) throw new Error(`Product ${alert.productId} not found`);

      // Find target offer or lowest-cost offer
      let targetOffer = product.secondaryOffers.find(
        (o) => o.shopId === params.targetShopId
      );
      if (!targetOffer && product.secondaryOffers.length > 0) {
        targetOffer = [...product.secondaryOffers].sort(
          (a, b) => a.shopBasePriceLkr - b.shopBasePriceLkr
        )[0];
      }

      if (!targetOffer) {
        throw new Error('No secondary shop offers available to switch to');
      }

      catalogStore.setPrimaryMerchant(
        product.id,
        targetOffer.shopId,
        user
      );

      const updatedProd = catalogStore.getProductById(product.id)!;
      const metrics = calculateMarginMetrics(
        updatedProd.salePriceLkr,
        updatedProd.primaryShopBasePriceLkr
      );

      alert.shopId = updatedProd.primaryShopId;
      alert.shopName = updatedProd.primaryShopName;
      alert.shopBasePriceLkr = updatedProd.primaryShopBasePriceLkr;
      alert.grossMarginLkr = metrics.grossMarginLkr;
      alert.marginPercent = metrics.marginPercent;
      alert.status = metrics.status;
      alert.isAcknowledged = true;
      alert.resolvedAt = now;
      alert.resolvedBy = user.name;
      alert.notes = `${alert.notes ? alert.notes + ' | ' : ''}Switched primary supplier to ${updatedProd.primaryShopName} (Base: Rs. ${updatedProd.primaryShopBasePriceLkr.toLocaleString()}). Margin restored to ${metrics.marginPercent}%.`;

      message = `Primary supplier switched to ${updatedProd.primaryShopName}. Margin restored to ${metrics.marginPercent}%.`;
    } else if (action === 'UNPUBLISH') {
      if (product) {
        catalogStore.togglePublish(product.id, user);
      }

      alert.isAcknowledged = true;
      alert.resolvedAt = now;
      alert.resolvedBy = user.name;
      alert.notes = `${alert.notes ? alert.notes + ' | ' : ''}Listing safety-unpublished from customer storefront to prevent selling at loss.`;

      message = `Product safety-unpublished from marketplace storefront.`;
    } else if (action === 'ACKNOWLEDGE') {
      alert.isAcknowledged = true;
      alert.resolvedAt = now;
      alert.resolvedBy = user.name;
      if (params.notes) {
        alert.notes = `${alert.notes ? alert.notes + ' | ' : ''}${params.notes}`;
      }
      message = `Margin alert acknowledged by ${user.name}.`;
    }

    this.alerts[alertIndex] = alert;

    // Log resolution to central audit trail
    auditService.recordLog({
      actor: user,
      action: 'MARGIN_ALERT_RESOLVE',
      entityType: 'MARGIN_ALERT',
      entityId: alert.id,
      summary: `Resolved margin alert for ${alert.productName} via ${action}: ${message}`,
      ipAddress,
      diff: {
        action: { before: undefined, after: action },
        status: { before: undefined, after: alert.status },
        marginPercent: { before: undefined, after: alert.marginPercent },
        isAcknowledged: { before: false, after: true },
      },
    });

    return {
      success: true,
      alert,
      message,
    };
  }

  public simulateShopPriceHike(
    productId: string,
    shopId: string,
    newBasePriceLkr: number,
    trigger: MarginAlertTrigger = 'ARRIVAL_PRICE_HIKE',
    user: SuperAdminSessionUser,
    ipAddress?: string
  ): MarginAlert {
    const product = catalogStore.getProductById(productId);
    if (!product) {
      throw new Error(`Product ${productId} not found`);
    }

    const metrics = calculateMarginMetrics(product.salePriceLkr, newBasePriceLkr);

    const alertId = `alert-sim-${Date.now()}`;
    const newAlert: MarginAlert = {
      id: alertId,
      productId: product.id,
      productName: product.name,
      sku: product.sku,
      shopId,
      shopName:
        product.primaryShopId === shopId
          ? product.primaryShopName
          : product.secondaryOffers.find((o) => o.shopId === shopId)?.shopName ?? 'Partner Shop',
      websiteSalePriceLkr: product.salePriceLkr,
      shopBasePriceLkr: newBasePriceLkr,
      grossMarginLkr: metrics.grossMarginLkr,
      marginPercent: metrics.marginPercent,
      status: metrics.status,
      triggeredBy: trigger,
      isAcknowledged: false,
      notes: `Restock arrival batch reported increased unit cost to Rs. ${newBasePriceLkr.toLocaleString()}. Gross margin recalculated to ${metrics.marginPercent}% (${metrics.status}).`,
      createdAt: new Date().toISOString(),
    };

    // Update product base price if it was the primary shop
    if (product.primaryShopId === shopId) {
      product.primaryShopBasePriceLkr = newBasePriceLkr;
      product.updatedAt = new Date().toISOString();
    }

    this.alerts.unshift(newAlert);

    auditService.recordLog({
      actor: user,
      action: 'MARGIN_ALERT_RESOLVE',
      entityType: 'MARGIN_ALERT',
      entityId: alertId,
      summary: `Racing Red watchdog flagged arrival price hike for ${product.name} (New Base: Rs. ${newBasePriceLkr.toLocaleString()}, Margin: ${metrics.marginPercent}%)`,
      ipAddress,
      diff: {
        shopBasePriceLkr: { before: product.primaryShopBasePriceLkr, after: newBasePriceLkr },
        marginStatus: { before: undefined, after: metrics.status },
      },
    });

    return newAlert;
  }
}

export const marginService = new MarginService();
