import type { Product } from "../../utility/services/catalog";
import { normaliseAttributeName } from "./attributeOptions";

const valueOf = (attrs: Record<string, string> | undefined, names: string[]): string => {
  const entry = Object.entries(attrs ?? {}).find(([key]) => names.includes(normaliseAttributeName(key)));
  return String(entry?.[1] ?? "").trim();
};

/** Short line shown under a product photo, e.g. "18K Gold" or "Gold · Natural". Empty when the product has no jewellery details. */
export function productSpecLine(product: Product): string {
  const metal = valueOf(product.attributes, ["metal", "material"]);
  const stone = valueOf(product.attributes, ["stonetype", "stone"]);

  // One purity across every variant (or on the product) reads as "18K Gold"; several purities are left for the product page
  const purities = new Set(
    (product.variants ?? []).map((v) => valueOf(v.attributes, ["purity", "metalpurity"])).filter(Boolean),
  );
  const productPurity = valueOf(product.attributes, ["purity", "metalpurity"]);
  const purity = purities.size === 1 ? [...purities][0] : purities.size === 0 ? productPurity : "";

  const metalLine = [purity, metal].filter(Boolean).join(" ");
  const stoneLine = stone && stone.toLowerCase() !== "none" ? stone : "";
  return [metalLine, stoneLine].filter(Boolean).join(" · ");
}
