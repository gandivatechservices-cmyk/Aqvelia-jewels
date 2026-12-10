import type { AttributeCounts, Product } from "utility/services/catalog";

export type AttrFilterKey = "carat" | "diamond" | "stone" | "shape" | "metal";

export type AttrFilterState = Record<AttrFilterKey, string[]>;

export const EMPTY_ATTR_FILTERS: AttrFilterState = { carat: [], diamond: [], stone: [], shape: [], metal: [] };

/** The jewellery filters shown in the sidebar, and the attribute names (ignoring case, spaces, _ and -) each one reads. */
export const ATTR_FILTER_DEFS: Array<{ key: AttrFilterKey; title: string; names: string[] }> = [
  { key: "metal", title: "Metal", names: ["metal", "metaltype", "material", "metalpurity"] },
  { key: "stone", title: "Stone Type", names: ["stonetype", "stone", "gemstone", "diamondtype", "diamond", "diamondquality"] },
  { key: "shape", title: "Stone Shape", names: ["stoneshape", "shape", "cut", "stonecut", "diamondshape"] },
];

const normaliseName = (name: string) => name.toLowerCase().replace(/[\s_-]+/g, "");

/** All values a product (and its variants) has for one filter, e.g. ["Rose Gold", "18KT"]. */
export function getAttrValues(product: Product, key: AttrFilterKey): string[] {
  const names = ATTR_FILTER_DEFS.find((def) => def.key === key)?.names ?? [];
  const found = new Map<string, string>();
  const read = (attributes?: Record<string, string>) => {
    Object.entries(attributes || {}).forEach(([name, raw]) => {
      if (!names.includes(normaliseName(name))) return;
      const value = String(raw ?? "").trim();
      if (value && !found.has(value.toLowerCase())) found.set(value.toLowerCase(), value);
    });
  };
  read(product.attributes);
  product.variants?.forEach((variant) => read(variant.attributes));
  return [...found.values()];
}

export type AttrOption = { label: string; value: string; count: number };

/** Distinct values across the given products, with how many products have each. Empty when no product has the attribute. */
export function buildAttrOptions(products: Product[], key: AttrFilterKey): AttrOption[] {
  const counts = new Map<string, AttrOption>();
  products.forEach((product) => {
    getAttrValues(product, key).forEach((value) => {
      const id = value.toLowerCase();
      const existing = counts.get(id);
      if (existing) existing.count += 1;
      else counts.set(id, { label: value, value: id, count: 1 });
    });
  });
  return sortAttrOptions([...counts.values()]);
}

/**
 * Options for one filter from the server's counts, which cover every product in the listing rather than only
 * the pages loaded so far. Counts under the filter's alternative attribute names are added together.
 */
export function buildAttrOptionsFromCounts(counts: AttributeCounts, key: AttrFilterKey): AttrOption[] {
  const names = ATTR_FILTER_DEFS.find((def) => def.key === key)?.names ?? [];
  const merged = new Map<string, AttrOption>();
  names.forEach((name) => {
    counts[name]?.forEach(({ label, count }) => {
      const id = label.toLowerCase();
      const existing = merged.get(id);
      if (existing) existing.count += count;
      else merged.set(id, { label, value: id, count });
    });
  });
  return sortAttrOptions([...merged.values()]);
}

// Numbers (carat weights) ascending, everything else A to Z
const sortAttrOptions = (list: AttrOption[]) =>
  list.sort((a, b) => {
    const na = parseFloat(a.label);
    const nb = parseFloat(b.label);
    if (!Number.isNaN(na) && !Number.isNaN(nb) && na !== nb) return na - nb;
    return a.label.localeCompare(b.label);
  });

/** True when the product matches every selected group (within a group, any selected value matches). */
export function matchesAttrFilters(product: Product, selected: AttrFilterState): boolean {
  return (Object.keys(selected) as AttrFilterKey[]).every((key) => {
    const wanted = selected[key];
    if (wanted.length === 0) return true;
    return getAttrValues(product, key).some((value) => wanted.includes(value.toLowerCase()));
  });
}

export const hasAnyAttrFilter = (selected: AttrFilterState) => (Object.keys(selected) as AttrFilterKey[]).some((k) => selected[k].length > 0);
