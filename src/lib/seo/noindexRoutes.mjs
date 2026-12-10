/**
 * Private or transactional routes that must never be indexed.
 * Plain .mjs with no imports so next.config.ts can load it directly.
 */
export const NOINDEX_ROUTES = [
  "admin",
  "account",
  "cart",
  "checkout",
  "orders",
  "wishlist",
  "login",
  "register",
  "forgot-password",
  "reset-password",
  "verify-email",
  "verify-reset-code",
  "search",
];
