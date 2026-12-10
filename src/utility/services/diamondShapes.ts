import { apiClient, type ApiResponse } from "utility/services/base";
import { API_ENDPOINTS } from "constants/apiEndpoints";

/** The photo and description shown for one stone shape in "Shop Diamonds by Shape". */
export type DiamondShape = {
  _id: string;
  name: string;
  /** diamondShapeKey(name), used to match the shape on products. */
  key: string;
  imageUrl?: string;
  description?: string;
  sortOrder: number;
  isActive: boolean;
};

/** null or "" removes a photo or description. */
export type DiamondShapePayload = {
  name?: string;
  imageUrl?: string | null;
  description?: string | null;
  sortOrder?: number;
  isActive?: boolean;
};

/** "Rose Cut", "rose-cut" and "ROSE  cut" all become "rose cut" (same rule as the server). */
export const diamondShapeKey = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const unwrap = async <T>(request: Promise<ApiResponse<T>>) => (await request).data;

export const diamondShapesService = {
  list: () => unwrap(apiClient.get<ApiResponse<DiamondShape[]>>(API_ENDPOINTS.DIAMOND_SHAPES.BASE)),
  create: (payload: DiamondShapePayload & { name: string }) =>
    unwrap(apiClient.post<ApiResponse<DiamondShape>>(API_ENDPOINTS.DIAMOND_SHAPES.BASE, payload)),
  update: (id: string, payload: DiamondShapePayload) =>
    unwrap(apiClient.patch<ApiResponse<DiamondShape>>(API_ENDPOINTS.DIAMOND_SHAPES.BY_ID(id), payload)),
  remove: (id: string) => apiClient.delete<ApiResponse<null>>(API_ENDPOINTS.DIAMOND_SHAPES.BY_ID(id)),
};
