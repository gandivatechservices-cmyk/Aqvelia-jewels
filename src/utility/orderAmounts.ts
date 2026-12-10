import { formatPrice } from "utility/formatMoney";

type OrderCurrencyInfo = { currency: string; baseCurrency?: string; fxRate?: number | null };

/**
 * An amount from an order, expressed in the store currency, so totals across orders can be added up. An order
 * charged in another currency (say AUD) records the store currency as `baseCurrency` and the rate used to get
 * from it to `currency` as `fxRate`; anything we can't relate to the store currency is left as recorded.
 */
export function inStoreCurrency(order: OrderCurrencyInfo, amount: number, storeCurrency: string): number {
  if (!storeCurrency || order.currency === storeCurrency) return amount;
  if (order.baseCurrency === storeCurrency && order.fxRate && order.fxRate > 0) return amount / order.fxRate;
  return amount;
}

/**
 * An order amount ready to show in the admin: in the store currency whenever the order recorded how to convert
 * it, otherwise as charged (so a figure is never labelled with a currency it isn't in).
 */
export function storeAmount(order: OrderCurrencyInfo, amount: number, storeCurrency: string): { amount: number; currency: string } {
  if (!storeCurrency || order.currency === storeCurrency) return { amount, currency: order.currency || storeCurrency };
  if (order.baseCurrency === storeCurrency && order.fxRate && order.fxRate > 0) {
    return { amount: Math.round((amount / order.fxRate) * 100) / 100, currency: storeCurrency };
  }
  return { amount, currency: order.currency };
}

/** True when the shopper paid in a currency other than the store's, so "Paid A$29.99" is worth showing. */
export const paidInOtherCurrency = (order: OrderCurrencyInfo, storeCurrency: string) =>
  Boolean(order.currency && storeCurrency && order.currency !== storeCurrency);

/** An order amount formatted in the store currency (see storeAmount). */
export function formatInStore(order: OrderCurrencyInfo, amount: number, storeCurrency: string): string {
  const shown = storeAmount(order, amount, storeCurrency);
  return formatPrice(shown.amount, shown.currency);
}
