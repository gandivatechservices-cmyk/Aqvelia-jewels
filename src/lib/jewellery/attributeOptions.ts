/**
 * The values an admin can pick for the Metal and Purity attributes, so spelling stays consistent
 * (and the storefront filters group them properly).
 *
 * Gold is sold by karat (24K = pure; the number after it is the fineness, parts per thousand).
 * Silver and platinum are sold by fineness. Sources:
 *   https://en.wikipedia.org/wiki/Fineness
 *   https://www.bullionstar.com/blogs/gold-silver-101/silver-purity/
 */
export const METALS = ["Gold", "Silver", "Platinum"] as const;

export type PurityOption = { value: string; label: string };

export const PURITIES_BY_METAL: Record<(typeof METALS)[number], PurityOption[]> = {
  Gold: [
    { value: "24K", label: "24K (999, pure gold)" },
    { value: "22K", label: "22K (916)" },
    { value: "18K", label: "18K (750)" },
    { value: "14K", label: "14K (585)" },
    { value: "10K", label: "10K (417)" },
    { value: "9K", label: "9K (375)" },
  ],
  Silver: [
    { value: "999", label: "999 (fine silver)" },
    { value: "958", label: "958 (Britannia)" },
    { value: "925", label: "925 (sterling)" },
    { value: "900", label: "900 (coin silver)" },
    { value: "800", label: "800" },
  ],
  Platinum: [
    { value: "999", label: "999" },
    { value: "950", label: "950 (jewellery standard)" },
    { value: "900", label: "900" },
    { value: "850", label: "850" },
  ],
};

/** Attribute names are compared ignoring case, spaces, "_" and "-" (so "Metal", "metal" and "METAL" all match). */
export const normaliseAttributeName = (name: string) => name.toLowerCase().replace(/[\s_-]+/g, "");

/** Finds which metal a value refers to ("gold", "White Gold" and "18K gold" all give "Gold"). */
export function metalFromValue(value?: string | null): (typeof METALS)[number] | null {
  const text = (value ?? "").toLowerCase();
  return METALS.find((metal) => text.includes(metal.toLowerCase())) ?? null;
}

/** Where the stone comes from. (Which cut it has is a separate attribute: Stone Shape.) */
export const STONE_TYPES = ["None", "Natural", "Lab-grown", "Moissanite", "Simulated"] as const;

/** The cut / shape of the stone. */
export const STONE_SHAPES = [
  "Round",
  "Oval",
  "Emerald",
  "Pear",
  "Princess",
  "Cushion",
  "Marquise",
  "Radiant",
  "Asscher",
  "Heart",
  "Baguette",
] as const;

/** Common carat sizes. Carat is typed freely in the admin; this list is only for reference (the backend seed script uses the same sizes). */
export const CARAT_SIZES = ["0.10", "0.15", "0.20", "0.25", "0.30", "0.40", "0.50", "0.75", "1.00", "1.25", "1.50", "2.00", "2.50", "3.00", "4.00", "5.00"] as const;
