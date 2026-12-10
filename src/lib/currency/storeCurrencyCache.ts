/**
 * The store currency, once it has been read in this browser session. It lives in a plain module (no React, no other
 * imports) so formatMoney and the settings service can read it without importing the hook that fetches it.
 */
let knownCurrency = "";

/** Trims and upper-cases a currency code; anything that isn't a 3-letter code comes back as "". */
export function normaliseCurrencyCode(value: string | null | undefined): string {
  const code = typeof value === "string" ? value.trim().toUpperCase() : "";
  return /^[A-Z]{3}$/.test(code) ? code : "";
}

/** The store currency, or "" while it isn't known yet (first paint, or the request failed). */
export function getKnownStoreCurrency(): string {
  return knownCurrency;
}

export function setKnownStoreCurrency(currency: string | null | undefined) {
  knownCurrency = normaliseCurrencyCode(currency);
}
