export const SITE_NAME = "AQVELIA";

/** Square brand logo (1200x1200). Google reads it from the structured data to show the logo in search results. */
export const LOGO_PATH = "/assets/images/aqvelia-logo-square.png";
export const LOGO_SIZE = 1200;

/** Wide share picture (1200x630) shown when a link is shared on social media or in chat apps. */
export const OG_IMAGE_PATH = "/assets/images/og-image.png";
export const OG_IMAGE_WIDTH = 1200;
export const OG_IMAGE_HEIGHT = 630;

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
