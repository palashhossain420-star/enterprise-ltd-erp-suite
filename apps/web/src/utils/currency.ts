export type CurrencyCode = 'USD' | 'BDT';

export function convertCurrency(
  amountUsd: number,
  currency: CurrencyCode,
  fxRateUsdBdt: number
): number {
  const safeAmount = Number(amountUsd || 0);
  if (currency === 'BDT') {
    return safeAmount * fxRateUsdBdt;
  }
  return safeAmount;
}

export function formatMoney(
  amountUsd: number,
  currency: CurrencyCode,
  fxRateUsdBdt: number,
  compact = false
): string {
  const value = convertCurrency(amountUsd, currency, fxRateUsdBdt);
  const symbol = currency === 'USD' ? '$' : 'BDT ';

  if (compact) {
    const abs = Math.abs(value);
    if (abs >= 1_000_000_000) return `${symbol}${(value / 1_000_000_000).toFixed(2)}B`;
    if (abs >= 1_000_000) return `${symbol}${(value / 1_000_000).toFixed(2)}M`;
    if (abs >= 1_000) return `${symbol}${(value / 1_000).toFixed(1)}K`;
  }

  return `${symbol}${value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatBdt(amountBdt: number): string {
  return `BDT ${Number(amountBdt || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
