"use client";

import { useEffect, useMemo, useState } from "react";
import { catalogService, type AttributeCounts, type Category } from "utility/services";
import { buildAttrOptionsFromCounts } from "utility/productAttributeFilters";
import { stoneShapes, stoneTabs, stoneTabTitle, useDiamondShapeDetails } from "components/diamonds/useDiamondShopData";
import type { SelectOption } from "components/ui/Select/types";

type ChoiceOption = SelectOption<string>;

/** Carat weights come from whichever attribute the store calls "carat" (e.g. "Carat Weight"). */
function caratOptions(counts: AttributeCounts | null): ChoiceOption[] {
  if (!counts) return [];
  const merged = new Map<string, string>();
  Object.entries(counts).forEach(([name, values]) => {
    if (!/carat|\bct\b/i.test(name)) return;
    values.forEach(({ label }) => merged.set(label.toLowerCase(), label));
  });
  return [...merged.values()]
    .sort((a, b) => parseFloat(a) - parseFloat(b) || a.localeCompare(b))
    .map((label) => ({ value: label, label }));
}

/** Every choice on the custom jewellery form, read from the store's own catalog (nothing is hard-coded). */
export function useCustomJewelleryOptions() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [counts, setCounts] = useState<AttributeCounts | null>(null);
  const [loading, setLoading] = useState(true);
  const shapeDetails = useDiamondShapeDetails();

  useEffect(() => {
    let alive = true;
    Promise.allSettled([catalogService.listCategories(), catalogService.getAttributeCounts()]).then(([cats, attrs]) => {
      if (!alive) return;
      if (cats.status === "fulfilled") setCategories((cats.value || []).filter((c) => !c.parentCategoryId));
      if (attrs.status === "fulfilled") setCounts(attrs.value);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, []);

  return useMemo(
    () => ({
      loading,
      categories: categories.map((c) => ({ value: c._id, label: c.name, imageUrl: c.imageUrl })),
      metals: counts ? buildAttrOptionsFromCounts(counts, "metal").map((o) => ({ value: o.label, label: o.label })) : [],
      stones: stoneTabs(counts).map((t) => ({ value: t.label, label: stoneTabTitle(t.label) })),
      shapes: stoneShapes(counts, shapeDetails).map((s) => ({ value: s.label, label: s.label, imageUrl: s.imageUrl })),
      carats: caratOptions(counts),
    }),
    [loading, categories, counts, shapeDetails]
  );
}
