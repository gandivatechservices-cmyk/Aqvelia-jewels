"use client";

import { useEffect, useState } from "react";
import { catalogService, diamondShapeKey, diamondShapesService, type AttributeCounts, type DiamondShape } from "utility/services";
import { buildAttrOptionsFromCounts, type AttrOption } from "utility/productAttributeFilters";

/** Stone type values that mean "no diamond", so they never get a tab. */
const NO_STONE = new Set(["none", "no stone", "n/a", "na", "-"]);
/** Tabs come in this order; any other stone type follows, A to Z. */
const TAB_ORDER = ["lab-grown", "lab grown", "natural"];

export type StoneTab = { label: string; value: string };

/** Store-wide counts, shared by both diamond sections (the service caches the request). */
export function useStoreAttributeCounts(): { counts: AttributeCounts | null; failed: boolean } {
  const [state, setState] = useState<{ counts: AttributeCounts | null; failed: boolean }>({ counts: null, failed: false });
  useEffect(() => {
    let alive = true;
    catalogService
      .getAttributeCounts()
      .then((counts) => alive && setState({ counts, failed: false }))
      .catch(() => alive && setState({ counts: null, failed: true }));
    return () => {
      alive = false;
    };
  }, []);
  return state;
}

/** Diamond types sold in the store (e.g. Lab-grown, Natural), as tabs. */
export function stoneTabs(counts: AttributeCounts | null): StoneTab[] {
  if (!counts) return [];
  const rank = (value: string) => {
    const index = TAB_ORDER.indexOf(value);
    return index === -1 ? TAB_ORDER.length : index;
  };
  return buildAttrOptionsFromCounts(counts, "stone")
    .filter((option) => !NO_STONE.has(option.value))
    .sort((a, b) => rank(a.value) - rank(b.value) || a.label.localeCompare(b.label))
    .map((option) => ({ label: option.label, value: option.value }));
}

/** A shape sold in the store, with its photo and description when an admin has added them. */
export type ShopShape = AttrOption & { imageUrl?: string; description?: string };

// Shape photos and descriptions, loaded once per visit (a failed load is retried on the next mount).
let shapeDetails: Promise<DiamondShape[]> | null = null;
const loadShapeDetails = () => {
  shapeDetails ??= diamondShapesService.list().catch((error) => {
    shapeDetails = null;
    throw error;
  });
  return shapeDetails;
};

/** Shape records from Admin → Diamond Shapes (hidden ones too); empty until loaded or if they can't be loaded. */
export function useDiamondShapeDetails(): DiamondShape[] {
  const [shapes, setShapes] = useState<DiamondShape[]>([]);
  useEffect(() => {
    let alive = true;
    loadShapeDetails()
      .then((list) => alive && setShapes(list))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);
  return shapes;
}

/**
 * Stone shapes for the store (e.g. Round, Oval), each with its photo and description. Shapes an admin has hidden are
 * left out; the rest follow the admin's order, and shapes with no record come last, A to Z.
 * By default only shapes that products use are listed. With `includeAll`, every shape the admin has added is listed
 * too, with a count of 0 when no product uses it yet.
 */
export function stoneShapes(
  counts: AttributeCounts | null,
  details: DiamondShape[] = [],
  { includeAll = false }: { includeAll?: boolean } = {},
): ShopShape[] {
  if (!counts) return [];
  const byKey = new Map(details.map((shape) => [shape.key, shape]));
  const rank = (key: string) => byKey.get(key)?.sortOrder ?? Number.MAX_SAFE_INTEGER;
  const sold: ShopShape[] = buildAttrOptionsFromCounts(counts, "shape").map((option) => {
    const detail = byKey.get(diamondShapeKey(option.value));
    return { ...option, imageUrl: detail?.imageUrl, description: detail?.description };
  });
  const soldKeys = new Set(sold.map((shape) => diamondShapeKey(shape.value)));
  const extra: ShopShape[] = includeAll
    ? details
        .filter((shape) => !soldKeys.has(shape.key))
        .map((shape) => ({ label: shape.name, value: shape.name, count: 0, imageUrl: shape.imageUrl, description: shape.description }))
    : [];
  return [...sold, ...extra]
    .filter((option) => byKey.get(diamondShapeKey(option.value))?.isActive !== false)
    .sort((a, b) => rank(diamondShapeKey(a.value)) - rank(diamondShapeKey(b.value)) || a.label.localeCompare(b.label));
}

/** "Lab-grown" → "Lab-grown Diamond"; a type that already names the stone is left as it is. */
export const stoneTabTitle = (label: string) => (/diamond|moissanite|sapphire|ruby|emerald/i.test(label) ? label : `${label} Diamond`);
