import { apiClient, type ApiResponse } from "utility/services/base";
import { API_ENDPOINTS } from "constants/apiEndpoints";

export type DiamondOrigin = "natural" | "lab_grown";

/** One product the diamond is set in. An empty variantIds list means every variant of the product. */
export type DiamondProductLink = { productId: string; variantIds: string[] };

/** Grading and certificate details; every one is optional. */
export type DiamondDetails = {
  description?: string;
  origin?: DiamondOrigin;
  shape?: string;
  /** Carat weight of one stone */
  caratWeight?: number;
  color?: string;
  clarity?: string;
  cut?: string;
  polish?: string;
  symmetry?: string;
  fluorescence?: string;
  measurements?: string;
  certificateLab?: string;
  certificateNumber?: string;
  certificateUrl?: string;
};

export type Diamond = DiamondDetails & {
  _id: string;
  domainId: string;
  name: string;
  images: string[];
  /** How many identical stones this entry stands for (missing = 1) */
  quantity?: number;
  links: DiamondProductLink[];
  isActive: boolean;
  /** Soft-deleted: only listed in the admin "Deleted" view */
  isDeleted?: boolean;
  createdAt?: string;
  updatedAt?: string;
};

/** A diamond as returned for one product page: variantIds are that product's variants it belongs to (empty = all). */
export type ProductDiamond = Omit<Diamond, "links" | "domainId"> & { variantIds: string[] };

/** For create/update: null clears an optional detail. Sending links replaces all of them. */
export type DiamondPayload = {
  domainId: string;
  name: string;
  images?: string[];
  /** Number of identical stones, at least 1 */
  quantity?: number;
  links?: DiamondProductLink[];
  isActive?: boolean;
} & { [K in keyof DiamondDetails]?: DiamondDetails[K] | null };

export const DIAMOND_ORIGIN_LABELS: Record<DiamondOrigin, string> = {
  natural: "Natural",
  lab_grown: "Lab-grown",
};

/** Short one-line summary, e.g. "1.02 ct · Round · G · VS1" or "12 × 0.02 ct · Round · G · VS1". */
export function diamondSpecLine(diamond: Pick<Diamond, "quantity" | "caratWeight" | "shape" | "color" | "clarity">): string {
  const quantity = diamondQuantity(diamond);
  const hasWeight = diamond.caratWeight !== undefined && diamond.caratWeight !== null;
  return [
    hasWeight ? `${quantity > 1 ? `${quantity} × ` : ""}${diamond.caratWeight} ct` : quantity > 1 ? `${quantity} stones` : undefined,
    diamond.shape,
    diamond.color,
    diamond.clarity,
  ]
    .filter(Boolean)
    .join(" · ");
}

/** Number of stones, never less than one. */
export function diamondQuantity(diamond: Pick<Diamond, "quantity">): number {
  return diamond.quantity && diamond.quantity > 0 ? diamond.quantity : 1;
}

/** Combined carat weight of all the stones, e.g. 12 × 0.02 ct = 0.24 ct (undefined when no weight is set). */
export function diamondTotalCarat(diamond: Pick<Diamond, "quantity" | "caratWeight">): number | undefined {
  if (diamond.caratWeight === undefined || diamond.caratWeight === null) return undefined;
  return Math.round(diamond.caratWeight * diamondQuantity(diamond) * 1000) / 1000;
}

/** True when the diamond belongs to the given variant (or to the whole product). */
export function diamondMatchesVariant(diamond: Pick<ProductDiamond, "variantIds">, variantId?: string | null): boolean {
  return diamond.variantIds.length === 0 || Boolean(variantId && diamond.variantIds.includes(variantId));
}

const unwrap = async <T>(request: Promise<ApiResponse<T>>) => (await request).data;

export const diamondsService = {
  /** Admin list — includes inactive diamonds; `deleted: true` returns the soft-deleted ones instead */
  listAdmin: (domainId?: string, deleted = false) =>
    unwrap(apiClient.get<ApiResponse<Diamond[]>>(API_ENDPOINTS.DIAMONDS.ADMIN(domainId, deleted))),

  /** Storefront: active diamonds set in this product */
  listForProduct: (productId: string) =>
    unwrap(apiClient.get<ApiResponse<ProductDiamond[]>>(API_ENDPOINTS.DIAMONDS.FOR_PRODUCT(productId))),

  get: (id: string) => unwrap(apiClient.get<ApiResponse<Diamond>>(API_ENDPOINTS.DIAMONDS.BY_ID(id))),

  create: (payload: DiamondPayload) =>
    unwrap(apiClient.post<ApiResponse<Diamond>>(API_ENDPOINTS.DIAMONDS.BASE(), payload)),

  update: (id: string, payload: Partial<DiamondPayload>) =>
    unwrap(apiClient.patch<ApiResponse<Diamond>>(API_ENDPOINTS.DIAMONDS.BY_ID(id), payload)),

  remove: (id: string) => apiClient.delete<ApiResponse<null>>(API_ENDPOINTS.DIAMONDS.BY_ID(id)),
};
