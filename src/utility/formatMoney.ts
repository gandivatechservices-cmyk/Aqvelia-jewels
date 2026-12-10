import { getKnownStoreCurrency, normaliseCurrencyCode } from "../lib/currency/storeCurrencyCache";

// Digits group the way people in the currency's home market expect (INR → 2,99,900).
// Any other currency uses the browser's locale.
const CURRENCY_LOCALES: Record<string, string> = {
  INR: "en-IN",
  USD: "en-US",
  GBP: "en-GB",
  EUR: "en-IE",
};

// For the bare number shown while no currency is known. Fixed, so the server and the browser print the same text.
const BARE_NUMBER_LOCALE = "en-US";

/** The currency to format in: the one given, else the store currency, else "" (nothing known yet). */
function resolveCurrency(currency?: string | null): string {
  return normaliseCurrencyCode(currency) || getKnownStoreCurrency();
}

function formatAmount(amount: number, currency: string | null | undefined, fractionDigits: number): string {
  const code = resolveCurrency(currency);
  const digits = { minimumFractionDigits: fractionDigits, maximumFractionDigits: fractionDigits };
  // With no known currency there is no right symbol to show, so print just the number.
  if (!code) return new Intl.NumberFormat(BARE_NUMBER_LOCALE, digits).format(amount);
  return new Intl.NumberFormat(CURRENCY_LOCALES[code], { style: "currency", currency: code, ...digits }).format(amount);
}

/**
 * Formats an amount in its currency (₹2,999.00). Without a currency it uses the store currency, and while that is
 * unknown it prints just the number (2,999.00) rather than guess a symbol.
 */
export function formatPrice(amount: number, currency?: string | null): string {
  return formatAmount(amount, currency, 2);
}

export const formatMoney = formatPrice;

/** Like formatPrice, but a whole amount drops its decimals (₹2,999, not ₹2,999.00) — for marketing copy. */
export function formatPriceCompact(amount: number, currency?: string | null): string {
  return formatAmount(amount, currency, Math.round(amount * 100) % 100 === 0 ? 0 : 2);
}

/**
 * The symbol for a currency (₹, $, €), worked out with Intl. Without a currency it uses the store currency,
 * and gives "" while that is unknown.
 */
export function getCurrencySymbol(currency?: string | null): string {
  const code = resolveCurrency(currency);
  if (!code) return "";
  const parts = new Intl.NumberFormat(CURRENCY_LOCALES[code], {
    style: "currency",
    currency: code,
    currencyDisplay: "narrowSymbol",
  }).formatToParts(0);
  return parts.find((part) => part.type === "currency")?.value ?? code;
}
