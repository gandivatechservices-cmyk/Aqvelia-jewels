"use client";

import { useEffect, useState } from "react";
import { settingsService } from "../utility/services/settings";
import { resetDeliverySettingsCache } from "./useDeliverySettings";
import { getKnownStoreCurrency, setKnownStoreCurrency } from "../lib/currency/storeCurrencyCache";

export { getKnownStoreCurrency };

// One fetch per page load, shared by every component that asks for the store currency.
let currencyPromise: Promise<string> | null = null;

/** Call after the currency is changed so components mounted afterwards don't read the stale cached value. */
export function updateStoreCurrencyCache(currency: string) {
  setKnownStoreCurrency(currency);
  currencyPromise = Promise.resolve(getKnownStoreCurrency());
  resetDeliverySettingsCache(); // the delivery amounts are quoted in the store currency
}

/** The store-level currency (from the store's settings); "" until it has loaded, or if it couldn't be read. */
export function useStoreCurrency(): string {
  const [currency, setCurrency] = useState(getKnownStoreCurrency());

  useEffect(() => {
    let active = true;
    currencyPromise ??= settingsService.getCurrency().then((value) => {
      if (value) setKnownStoreCurrency(value);
      else currencyPromise = null; // couldn't read it, so the next component that mounts tries again
      return getKnownStoreCurrency();
    });
    currencyPromise.then((value) => {
      if (active) setCurrency(value);
    });
    return () => {
      active = false;
    };
  }, []);

  return currency;
}
