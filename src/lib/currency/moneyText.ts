import { getSnapshot, formatDisplayPrice } from "./displayCurrencyStore";
import { getKnownStoreCurrency } from "./storeCurrencyCache";
import { getCurrencySymbol } from "../../utility/formatMoney";

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Offer and coupon text is written with store-currency amounts ("₹200 off over ₹1,500", "Add ₹500.00 more"). When the
 * shopper is looking at prices in another currency those amounts are converted the same way, so the text agrees with
 * the prices beside it; otherwise it is left as written. Components that show this should also call useDisplayCurrency()
 * so they re-render when the shopper changes currency.
 */
export function localizeMoneyText(text: string | null | undefined, storeCurrency: string = getKnownStoreCurrency()): string {
  if (!text) return "";
  const symbol = getCurrencySymbol(storeCurrency);
  if (!symbol) return text;

  const { display, base, rates } = getSnapshot();
  const converting = Boolean(display && display !== storeCurrency && base && rates);
  // "₹" is how offer text has always been written; the store currency's own symbol is accepted too.
  const symbols = symbol === "₹" ? ["₹"] : ["₹", symbol];
  const pattern = new RegExp(`(?:${symbols.map(escapeRegExp).join("|")})\\s?(\\d[\\d,]*(?:\\.\\d+)?)`, "g");

  return text.replace(pattern, (_match, amount: string) =>
    converting ? formatDisplayPrice(Number(amount.replace(/,/g, "")), storeCurrency) : `${symbol}${amount}`,
  );
}
