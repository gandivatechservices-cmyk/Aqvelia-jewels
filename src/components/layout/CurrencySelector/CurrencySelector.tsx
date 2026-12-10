"use client";

import { Select } from "../../ui/Select";
import { DISPLAY_CURRENCIES } from "../../../lib/currency/currencies";
import { useDisplayCurrency } from "../../../hooks/useDisplayCurrency";
import { useStoreCurrency } from "../../../hooks/useStoreCurrency";
import styles from "./CurrencySelector.module.css";

type Props = { className?: string };

/** Lets a shopper pick the currency prices are shown in. Checkout still charges in the store currency. */
export function CurrencySelector({ className = "" }: Props) {
  const storeCurrency = useStoreCurrency();
  const { displayCurrency, ratesStatus, setDisplayCurrency } = useDisplayCurrency();
  const value = displayCurrency ?? storeCurrency;

  // The store currency is unknown until it has loaded (or if it couldn't be read): render nothing rather
  // than a blank option.
  if (!storeCurrency) return null;

  // Always offer the store's own currency, even if it isn't in the shared list.
  const currencies = DISPLAY_CURRENCIES.some((c) => c.code === storeCurrency)
    ? DISPLAY_CURRENCIES
    : [{ code: storeCurrency, name: storeCurrency }, ...DISPLAY_CURRENCIES];

  const options = currencies.map((currency) => ({
    value: currency.code,
    label: `${currency.code} · ${currency.name}`,
    shortLabel: currency.code,
  }));

  return (
    <div
      className={`${styles.wrapper} ${className}`}
      title={ratesStatus === "error" ? "Exchange rates unavailable right now" : "Show prices in"}
    >
      <Select
        variant="pill"
        size="sm"
        fullWidth={false}
        searchable
        menuAlign="right"
        menuMinWidth={240}
        ariaLabel="Show prices in currency"
        options={options}
        value={value}
        onChange={(code) => setDisplayCurrency(code === storeCurrency ? null : code)}
      />
    </div>
  );
}
