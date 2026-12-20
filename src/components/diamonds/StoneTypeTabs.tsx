"use client";

import { useEffect, useRef } from "react";
import { stoneTabTitle, type StoneTab } from "./useDiamondShopData";
import styles from "./DiamondSections.module.css";

/**
 * "Lab-grown Diamond" / "Natural Diamond" switch (same pill tabs as the Bestsellers section).
 * When the row is wider than the screen, the chosen tab slides itself into the middle so it is never cut off.
 */
export function StoneTypeTabs({ tabs, value, onChange, label }: { tabs: StoneTab[]; value: string; onChange: (value: string) => void; label: string }) {
  const rowRef = useRef<HTMLDivElement>(null);
  const isFirstRun = useRef(true);

  useEffect(() => {
    const row = rowRef.current;
    const active = row?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!row || !active) return;
    // Scroll only the tab row (never the page) so the chosen tab sits in the centre.
    const target = active.offsetLeft - (row.clientWidth - active.offsetWidth) / 2;
    const left = Math.max(0, Math.min(target, row.scrollWidth - row.clientWidth));
    row.scrollTo({ left, behavior: isFirstRun.current ? "auto" : "smooth" });
    isFirstRun.current = false;
  }, [value, tabs.length]);

  if (tabs.length < 2) return null;
  return (
    <div ref={rowRef} className={styles.tabs} role="tablist" aria-label={label}>
      {tabs.map((tab) => {
        const active = tab.value === value;
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={active}
            className={`${styles.tab} ${active ? styles.tabActive : ""}`}
            onClick={() => onChange(tab.value)}
          >
            {stoneTabTitle(tab.label)}
          </button>
        );
      })}
    </div>
  );
}
