export const SITE_NAME = "AQVELIA";

/** Full square brand logo (512x512) used for structured data and social share previews. */
export const LOGO_PATH = "/assets/images/aqvelia-logo-square.png";

export const SITE_DESCRIPTION =
  "Timeless elegance, crafted for you. Discover exquisite fine jewelry, diamond rings, necklaces, earrings, and bespoke craftsmanship at AQVELIA.";

/** Public site URL. Set NEXT_PUBLIC_SITE_URL in production (e.g. https://ornivajewels.com). */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://ornivajewels.com").replace(/\/+$/, "");

export function absoluteUrl(path: string): string {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

/** Trim text to a search-result friendly length without cutting a word in half. */
export function toSnippet(text: string | undefined, max = 155): string {
  const clean = (text || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).replace(/\s+\S*$/, "")}…`;
}
