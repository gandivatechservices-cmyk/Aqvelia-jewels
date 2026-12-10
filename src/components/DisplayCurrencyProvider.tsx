"use client";

import { useEffect, type ReactNode } from "react";
import { ensureRates, initDisplayCurrency } from "../lib/currency/displayCurrencyStore";
import { useDisplayCurrency } from "../hooks/useDisplayCurrency";
import { useStoreCurrency } from "../hooks/useStoreCurrency";

/** Loads the shopper's saved currency choice, and keeps exchange rates for the store currency up to date. */
export function DisplayCurrencyProvider({ children }: { children: ReactNode }) {
  const storeCurrency = useStoreCurrency();
  const { displayCurrency } = useDisplayCurrency();

  useEffect(() => {
    initDisplayCurrency();
  }, []);

  useEffect(() => {
    // Rates are only needed once a shopper has picked a different currency.
    if (displayCurrency && displayCurrency !== storeCurrency) void ensureRates(storeCurrency);
  }, [displayCurrency, storeCurrency]);

  return <>{children}</>;
}
