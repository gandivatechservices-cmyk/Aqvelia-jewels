/** Rates are "how much of each currency equals 1 unit of the base currency" (so the base itself is 1). */
export type RateTable = Record<string, number>;

/**
 * Converts an amount between two currencies using rates quoted against one base currency.
 * Returns null when a needed rate is missing, so the caller can fall back to the original amount.
 */
export function convertAmount(amount: number, from: string, to: string, base: string, rates: RateTable | null): number | null {
  if (from === to) return amount;
  if (!rates) return null;
  const fromRate = from === base ? 1 : rates[from];
  const toRate = to === base ? 1 : rates[to];
  if (!fromRate || !toRate) return null;
  return (amount / fromRate) * toRate;
}
