export function formatLkr(amount: number, decimals = 0): string {
  return (
    'LKR ' +
    Number(amount).toLocaleString('en-LK', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })
  );
}

export function calculateSavingsLkr(regularPriceLkr?: number, salePriceLkr?: number): number {
  if (!regularPriceLkr || !salePriceLkr || regularPriceLkr <= salePriceLkr) {
    return 0;
  }
  return regularPriceLkr - salePriceLkr;
}

export function calculateDiscountPercent(regularPriceLkr?: number, salePriceLkr?: number): number {
  const savings = calculateSavingsLkr(regularPriceLkr, salePriceLkr);
  if (savings <= 0 || !regularPriceLkr) {
    return 0;
  }
  return Math.round((savings / regularPriceLkr) * 100);
}

export function formatSlDate(isoDate?: string): string {
  if (!isoDate) return '';
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-LK', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  });
}
