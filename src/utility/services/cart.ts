import { apiClient, type ApiResponse } from "utility/services/base";
import { API_ENDPOINTS } from "constants/apiEndpoints";

export type BackendCartItem = {
  _id: string;
  productId: string;
  variantId: string;
  domainId?: string;
  categoryId?: string;
  name?: string;
  brand?: string;
  price?: number;
  mrp?: number;
  currency?: string;
  image?: string;
  quantity: number;
  bonusQty?: number;
  stock?: number;
  variantLabel?: string;
};

export type BackendCart = {
  _id: string;
  userId: string;
  items: BackendCartItem[];
};

const unwrap = async <T>(request: Promise<ApiResponse<T>>) => (await request).data;

let cartInFlight: Promise<BackendCart> | null = null;
let lastCartTime = 0;
let lastCartResult: BackendCart | null = null;

// Adding/removing an item is sent in the background (the UI updates first), so a cart read can overtake it and come
// back without the change — which used to wipe the item you had just added ("Buy Now" opens the cart page, which
// reloads the cart straight away). Changes are therefore tracked, and a read waits for them and is thrown away
// (and repeated) if one starts while it is in flight.
let mutationVersion = 0;
const pendingMutations = new Set<Promise<unknown>>();

function trackMutation<T>(request: Promise<T>): Promise<T> {
  mutationVersion += 1;
  cartInFlight = null;
  lastCartResult = null;
  const tracked: Promise<T> = request.finally(() => {
    pendingMutations.delete(tracked);
    mutationVersion += 1;
  });
  pendingMutations.add(tracked);
  return tracked;
}

async function settleMutations() {
  while (pendingMutations.size > 0) {
    await Promise.allSettled([...pendingMutations]);
  }
}

const fetchCart = () => unwrap(apiClient.get<ApiResponse<BackendCart>>(API_ENDPOINTS.CART.BASE));

/** Reads the cart once no change is pending and none started while reading, so it reflects everything sent so far. */
async function readSettledCart(): Promise<BackendCart> {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    await settleMutations();
    const versionAtStart = mutationVersion;
    const data = await fetchCart();
    if (versionAtStart === mutationVersion && pendingMutations.size === 0) return data;
  }
  await settleMutations();
  return fetchCart();
}

export const cartService = {
  getCart: (): Promise<BackendCart> => {
    if (cartInFlight) {
      return cartInFlight;
    }
    const now = Date.now();
    if (lastCartResult && now - lastCartTime < 1500) {
      return Promise.resolve(lastCartResult);
    }
    const promise: Promise<BackendCart> = readSettledCart()
      .then((data) => {
        // Only remember it if nothing changed the cart since this read began (a change resets cartInFlight).
        if (cartInFlight === promise) {
          lastCartResult = data;
          lastCartTime = Date.now();
          cartInFlight = null;
        }
        return data;
      })
      .catch((err) => {
        if (cartInFlight === promise) cartInFlight = null;
        throw err;
      });
    cartInFlight = promise;
    return promise;
  },
  addItem: (payload: { productId: string; variantId: string; quantity: number }) =>
    trackMutation(unwrap(apiClient.post<ApiResponse<BackendCart>>(API_ENDPOINTS.CART.ITEMS, payload))),
  updateItem: (variantId: string, quantity: number) =>
    trackMutation(
      unwrap(apiClient.patch<ApiResponse<BackendCart>>(API_ENDPOINTS.CART.ITEM_BY_VARIANT(variantId), { quantity })),
    ),
  removeItem: (variantId: string) =>
    trackMutation(unwrap(apiClient.delete<ApiResponse<BackendCart>>(API_ENDPOINTS.CART.ITEM_BY_VARIANT(variantId)))),
  clearCart: () => trackMutation(unwrap(apiClient.delete<ApiResponse<BackendCart>>(API_ENDPOINTS.CART.BASE))),
};
