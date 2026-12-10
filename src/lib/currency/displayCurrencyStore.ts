import { DISPLAY_CURRENCY_CODES } from "./currencies";
import { convertAmount, type RateTable } from "./convert";
import { formatPrice } from "../../utility/formatMoney";
import { apiClient, type ApiResponse } from "../../utility/services/base";
import { API_ENDPOINTS } from "../../constants/apiEndpoints";
import { getKnownStoreCurrency, normaliseCurrencyCode } from "./storeCurrencyCache";

const CHOICE_KEY = "displayCurrency";
const RATES_KEY = "fxRates:v3";
const RATES_TTL_MS = 60 * 60 * 1000;

export type DisplayCurrencyState = {
  /** The currency the shopper chose to see prices in (null = just show the store currency). */
  display: string | null;
  /** The currency the rates are quoted against (the store currency). */
  base: string | null;
  rates: RateTable | null;
  status: "idle" | "loading" | "ready" | "error";
};

const SERVER_STATE: DisplayCurrencyState = { display: null, base: null, rates: null, status: "idle" };
let state: DisplayCurrencyState = SERVER_STATE;
const listeners = new Set<() => void>();
let initialised = false;

function setState(patch: Partial<DisplayCurrencyState>) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const getSnapshot = () => state;
export const getServerSnapshot = () => SERVER_STATE;

function readJson<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

/** Reads the saved choice and cached rates. Call once on the client, after hydration. */
export function initDisplayCurrency() {
  if (initialised || typeof window === "undefined") return;
  initialised = true;
  let saved: string | null = null;
  try {
    saved = window.localStorage.getItem(CHOICE_KEY);
  } catch {
    saved = null;
  }
  const cached = readJson<{ base: string; rates: RateTable; fetchedAt: number }>(RATES_KEY);
  setState({
    display: saved && DISPLAY_CURRENCY_CODES.includes(saved) ? saved : null,
    base: cached?.base ?? null,
    rates: cached?.rates ?? null,
    status: cached ? "ready" : "idle",
  });
}

/**
 * Reads the rates from our own backend — the same ones an order is charged at — so the converted amounts shown while
 * browsing match what the payment window asks for. (There is no fallback to a third-party rate site: the backend
 * already has its own backups, and a different source would put the page and the charge out of step again.)
 */
async function fetchRates(base: string): Promise<RateTable> {
  const res = await apiClient.get<ApiResponse<{ base: string; rates: RateTable }>>(
    `${API_ENDPOINTS.CURRENCY.RATES}?base=${encodeURIComponent(base)}`,
  );
  const rates = res.data?.rates;
  if (!rates || Object.keys(rates).length === 0) throw new Error("No rates returned");
  return rates;
}

/** Fetches (or reuses cached) rates quoted against the store currency. */
export async function ensureRates(base: string) {
  if (typeof window === "undefined" || !base) return;
  const cached = readJson<{ base: string; rates: RateTable; fetchedAt: number }>(RATES_KEY);
  if (cached && cached.base === base && Date.now() - cached.fetchedAt < RATES_TTL_MS) {
    if (state.base !== base || !state.rates) setState({ base, rates: cached.rates, status: "ready" });
    return;
  }
  setState({ base, status: "loading" });
  try {
    const rates = { ...(await fetchRates(base)), [base]: 1 };
    window.localStorage.setItem(RATES_KEY, JSON.stringify({ base, rates, fetchedAt: Date.now() }));
    setState({ base, rates, status: "ready" });
  } catch {
    // Keep any older rates we already have; if there are none, prices simply stay in the store currency.
    setState({ status: state.rates ? "ready" : "error" });
  }
}

/**
 * The currency the shopper should be charged in: the one they picked for browsing, unless it is the store currency
 * itself (undefined = just the store currency). Used for the coupon checks, which are made the way the order will be.
 */
export function getChargeCurrency(storeCurrency: string): string | undefined {
  return state.display && state.display !== storeCurrency ? state.display : undefined;
}

export function setDisplayCurrency(code: string | null) {
  const next = code && DISPLAY_CURRENCY_CODES.includes(code) ? code : null;
  try {
    if (next) window.localStorage.setItem(CHOICE_KEY, next);
    else window.localStorage.removeItem(CHOICE_KEY);
  } catch {
    // Choice just won't be remembered.
  }
  setState({ display: next });
}

/**
 * Formats a catalog price for browsing. If the shopper picked another currency and rates are available,
 * the amount is converted into it; otherwise it is shown in its own currency.
 * Never use this for amounts that are actually charged (checkout, orders, invoices).
 */
export function formatDisplayPrice(amount: number, fromCurrency?: string | null): string {
  // An amount with no currency of its own is in the store currency. The one just loaded from the API is preferred
  // over state.base (a possibly stale copy from localStorage). With nothing known, `from` is "" and the bare number shows.
  const from = normaliseCurrencyCode(fromCurrency) || getKnownStoreCurrency() || normaliseCurrencyCode(state.base);
  const { display, base, rates } = state;
  if (!from || !display || display === from || !base || !rates) return formatPrice(amount, from);
  const converted = convertAmount(amount, from, display, base, rates);
  if (converted === null) return formatPrice(amount, from);
  return formatPrice(converted, display);
}
