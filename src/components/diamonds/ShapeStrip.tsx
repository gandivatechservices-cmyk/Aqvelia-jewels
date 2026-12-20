"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "../icons";
import { DiamondShapePicture } from "./DiamondShapePicture";
import type { ShopShape } from "./useDiamondShopData";
import styles from "./DiamondSections.module.css";

type ShapeStripProps = {
  shapes: ShopShape[];
  selected: string;
  onSelect: (value: string) => void;
};

/** Shape tiles in two rows that scroll sideways (swipe on phones, arrows on bigger screens). */
export function ShapeStrip({ shapes, selected, onSelect }: ShapeStripProps) {
  const trackRef = useRef<HTMLUListElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const updateArrows = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    updateArrows();
    el.addEventListener("scroll", updateArrows, { passive: true });
    const observer = new ResizeObserver(updateArrows);
    observer.observe(el);
    return () => {
      el.removeEventListener("scroll", updateArrows);
      observer.disconnect();
    };
  }, [updateArrows, shapes.length]);

  const scrollBy = (dir: 1 | -1) => {
    const el = trackRef.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" });
  };

  return (
    <div className={styles.shapeStrip}>
      <button
        type="button"
        className={`${styles.stripArrow} ${styles.stripArrowPrev}`}
        onClick={() => scrollBy(-1)}
        disabled={!canPrev}
        aria-label="Previous shapes"
      >
        <ChevronLeftIcon size={18} />
      </button>

      <ul ref={trackRef} className={styles.shapeGrid}>
        {shapes.map((shape) => (
          <li key={shape.value}>
            <button
              type="button"
              className={`${styles.shapeCard} ${shape.value === selected ? styles.shapeCardActive : ""}`}
              aria-pressed={shape.value === selected}
              onClick={() => onSelect(shape.value)}
            >
              <DiamondShapePicture shape={shape.label} src={shape.imageUrl} size={56} />
              <span className={styles.shapeName}>{shape.label}</span>
            </button>
          </li>
        ))}
      </ul>

      <button
        type="button"
        className={`${styles.stripArrow} ${styles.stripArrowNext}`}
        onClick={() => scrollBy(1)}
        disabled={!canNext}
        aria-label="More shapes"
      >
        <ChevronRightIcon size={18} />
      </button>
    </div>
  );
}
