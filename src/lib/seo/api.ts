import type { Catalog, Category, Domain, Product } from "utility/services/catalog";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:6100/api";

/** Server-side GET against the catalog API. Returns null on any failure so builds never break. */
async function apiGet<T>(path: string, revalidate = 3600): Promise<T | null> {
  try {
    const res = await fetch(`${API_URL}${path}`, {
      headers: { "ngrok-skip-browser-warning": "true" },
      next: { revalidate },
    });
    if (!res.ok) return null;
    const payload = await res.json();
    return (payload?.data ?? null) as T | null;
  } catch {
    return null;
  }
}

export const seoApi = {
  product: (id: string) => apiGet<Product>(`/products/${encodeURIComponent(id)}`),
  categories: () => apiGet<Category[]>("/categories"),
  catalogs: () => apiGet<Catalog[]>("/catalogs"),
  catalog: (id: string) => apiGet<Catalog>(`/catalogs/${encodeURIComponent(id)}`),
  domains: () => apiGet<Domain[]>("/domains"),
  /** The store currency, or "" if it couldn't be read. Leave priceCurrency out in that case rather than guess one. */
  currency: async () => (await apiGet<{ currency: string }>("/settings/currency"))?.currency ?? "",
  products: (page: number, limit: number) =>
    apiGet<{ items: Product[]; total: number }>(`/products?page=${page}&limit=${limit}`),
};
