"use client";

import { useEffect, useState } from "react";
import type { HomeSlot } from "utility/homeData";

/**
 * Reads one home-page section from its slot (see utility/homeData.ts).
 *
 * Shows the last loaded copy straight away, refreshes it quietly when it is stale, and reports an error
 * only when there is nothing to show. Each section calls this on its own, so it renders as soon as its
 * own request finishes, whatever the other sections are doing.
 *
 * `enabled = false` holds the request back (e.g. extra data that should only load after the first view is up).
 */
export function useHomeSlot<T>(slot: HomeSlot<T>, enabled = true): { data: T | null; error: string | null } {
  const [data, setData] = useState<T | null>(slot.peek);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled || slot.isFresh()) return;
    let alive = true;
    slot
      .load()
      .then((result) => alive && setData(result))
      .catch((err: unknown) => {
        if (alive && !slot.peek()) setError(err instanceof Error ? err.message : "Failed to load storefront data.");
      });
    return () => {
      alive = false;
    };
  }, [slot, enabled]);

  return { data, error };
}
