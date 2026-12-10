"use client";

import { useSyncExternalStore } from "react";
import {
  formatDisplayPrice,
  getServerSnapshot,
  getSnapshot,
  setDisplayCurrency,
  subscribe,
} from "../lib/currency/displayCurrencyStore";

/**
 * Subscribes a component to the shopper's currency choice, so it re-renders when it changes.
 * Call it in any component (or page) that shows catalog prices through formatDisplayPrice.
 */
export function useDisplayCurrency() {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return {
    displayCurrency: state.display,
    ratesStatus: state.status,
    /** True when prices on screen are being converted (a currency is picked and rates are loaded). */
    isConverting: Boolean(state.display && state.base && state.display !== state.base && state.rates),
    setDisplayCurrency,
    formatDisplayPrice,
  };
}
