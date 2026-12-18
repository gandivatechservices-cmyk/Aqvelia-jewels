import { apiClient, type ApiResponse } from "utility/services/base";
import { API_ENDPOINTS } from "constants/apiEndpoints";
import { getCurrencySymbol } from "utility/formatMoney";
import { getKnownStoreCurrency } from "lib/currency/storeCurrencyCache";

export interface DeliverySettings {
  freeDeliveryThreshold: number;
  standardDeliveryFee: number;
  currency: string;
  currencySymbol: string;
  freeDeliveryMessage: string;
  estimatedDays: string;
}

export interface StoreInfoSettings {
  name: string;
  email: string;
  phone: string;
  supportEmail: string;
  address: string;
}

export interface HeaderLink {
  label: string;
  url: string;
}

export interface HeaderSettings {
  announcement: { enabled: boolean; items: string[] };
  links: HeaderLink[];
  logo: { text: string; tagline: string; imageUrl: string | null };
  search: { placeholder: string; buttonLabel: string };
  basketLabel: string;
}

/** The header as it was before it became editable; used until the real one loads, or if it can't be loaded. */
export const DEFAULT_HEADER_SETTINGS: HeaderSettings = {
  announcement: { enabled: true, items: ["Free Shipping", "30 Days Easy Return", "Certified Jewellery", "Secure Payments"] },
  links: [
    { label: "Track Order", url: "/orders" },
    { label: "Contact", url: "/contact" },
  ],
  logo: { text: "AQVELIA", tagline: "Timeless Elegance", imageUrl: null },
  search: { placeholder: "Search fine jewelry, diamonds, rings & more...", buttonLabel: "Search" },
  basketLabel: "Cart",
};

export interface AllSettings {
  delivery: DeliverySettings;
  storeInfo: StoreInfoSettings;
  currency: string;
  header: HeaderSettings;
}

const fetchHeader = async (): Promise<HeaderSettings> => {
  const res = await apiClient.get<ApiResponse<HeaderSettings>>(API_ENDPOINTS.SETTINGS.HEADER);
  return res.data;
};

const fetchCurrency = async (): Promise<string> => {
  const res = await apiClient.get<ApiResponse<{ currency: string }>>(API_ENDPOINTS.SETTINGS.CURRENCY);
  return res.data.currency;
};

/**
 * Used only when the delivery settings can't be loaded. The currency is the store currency (or "" if that isn't
 * known yet) and the message names no currency or amount, so it never shows a symbol the store doesn't charge in.
 */
function fallbackDeliverySettings(): DeliverySettings {
  const currency = getKnownStoreCurrency();
  return {
    freeDeliveryThreshold: 40,
    standardDeliveryFee: 4,
    currency,
    currencySymbol: getCurrencySymbol(currency),
    freeDeliveryMessage: "Free delivery on qualifying orders",
    estimatedDays: "2–3 business days",
  };
}

const fetchDeliverySettings = async (): Promise<DeliverySettings> => {
  const res = await apiClient.get<ApiResponse<DeliverySettings>>(API_ENDPOINTS.SETTINGS.DELIVERY);
  return res.data;
};

export const settingsService = {
  async getDeliverySettings(): Promise<DeliverySettings> {
    try {
      return await fetchDeliverySettings();
    } catch {
      return fallbackDeliverySettings();
    }
  },

  /** Throws on failure — for marketing copy that must not show an amount the store never configured. */
  loadDeliverySettings: fetchDeliverySettings,

  /** Admin only. Returns the delivery settings the backend saved. */
  async updateDeliverySettings(
    patch: Pick<DeliverySettings, "freeDeliveryThreshold" | "standardDeliveryFee" | "freeDeliveryMessage" | "estimatedDays">,
  ): Promise<DeliverySettings> {
    const res = await apiClient.patch<ApiResponse<DeliverySettings>>(API_ENDPOINTS.SETTINGS.DELIVERY, patch);
    return res.data;
  },

  async getStoreInfo(): Promise<StoreInfoSettings> {
    try {
      const res = await apiClient.get<ApiResponse<StoreInfoSettings>>(API_ENDPOINTS.SETTINGS.STORE);
      return res.data;
    } catch {
      return {
        name: "Aqvelia",
        email: "returns@aqveliajewels.com",
        phone: "+91 97232 60109",
        supportEmail: "returns@aqveliajewels.com",
        address: "United Kingdom",
      };
    }
  },

  /** The store currency, or "" if it couldn't be read. */
  async getCurrency(): Promise<string> {
    try {
      return await fetchCurrency();
    } catch {
      return "";
    }
  },

  /** Throws on failure — for screens (the admin settings page) that must not show a made-up default. */
  loadCurrency: fetchCurrency,

  /** Admin only. Returns the currency the backend saved. */
  async setCurrency(currency: string): Promise<string> {
    const res = await apiClient.put<ApiResponse<{ currency: string }>>(API_ENDPOINTS.SETTINGS.CURRENCY, { currency });
    return res.data.currency;
  },

  async getHeaderSettings(): Promise<HeaderSettings> {
    try {
      return await fetchHeader();
    } catch {
      return DEFAULT_HEADER_SETTINGS;
    }
  },

  /** Throws on failure — for the admin settings page, which must not show a made-up default. */
  loadHeaderSettings: fetchHeader,

  /** Admin only. Returns the header the backend saved. */
  async updateHeaderSettings(header: HeaderSettings): Promise<HeaderSettings> {
    const res = await apiClient.patch<ApiResponse<HeaderSettings>>(API_ENDPOINTS.SETTINGS.HEADER, header);
    return res.data;
  },

  async getAllSettings(): Promise<AllSettings> {
    try {
      const res = await apiClient.get<ApiResponse<AllSettings>>(API_ENDPOINTS.SETTINGS.BASE);
      return res.data;
    } catch {
      return {
        delivery: fallbackDeliverySettings(),
        storeInfo: {
          name: "Aqvelia",
          email: "returns@aqveliajewels.com",
          phone: "+91 97232 60109",
          supportEmail: "returns@aqveliajewels.com",
          address: "United Kingdom",
        },
        currency: getKnownStoreCurrency(),
        header: DEFAULT_HEADER_SETTINGS,
      };
    }
  },
};
