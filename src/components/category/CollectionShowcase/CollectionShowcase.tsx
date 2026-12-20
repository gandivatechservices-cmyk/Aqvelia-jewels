"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { ArrowRightIcon, ChevronLeftIcon, ChevronRightIcon } from "components/icons";
import { getCategoryVisual } from "components/icons/categoryIconMap";
import { Reveal } from "components/common/Reveal";
import type { Category } from "utility/services";
import styles from "./CollectionShowcase.module.css";

/** One tile in the strip. Use this to show anything (offers, "Bestsellers", "New Launch"), not only categories. */
export type CollectionItem = {
  id: string;
  name: string;
  href: string;
  imageUrl?: string;
  /** Shown if `imageUrl` is missing or fails to load. */
  fallbackImage?: string;
};

export type CollectionShowcaseProps = {
  title?: string;
  subtitle?: string;
  viewAllText?: string;
  viewAllHref?: string;
  /** Categories to show. Turned into tiles linking to `/category/{slug}`. */
  categories?: Category[];
  /** Extra tiles placed before the categories (e.g. Bestsellers, New Launch). */
  leadingItems?: CollectionItem[];
  /** Full list of tiles. When given, `categories` and `leadingItems` are ignored. */
  items?: CollectionItem[];
  /** How many tiles to show at most (0 = all). */
  limit?: number;
  /** Rows on small screens (the strip still scrolls sideways). Desktop is always one row. */
  mobileRows?: 1 | 2;
  /** On small screens, hide the header link and show a "View all" card at the end of the strip instead. */
  viewAllTile?: boolean;
  /** Label under the "View all" card. */
  viewAllTileText?: string;
  loading?: boolean;
  error?: string | null;
  className?: string;
};

const SKELETON_COUNT = 8;

export const categoryToCollectionItem = (category: Category): CollectionItem => {
  const visual = getCategoryVisual(category.slug, category.name);
  return {
    id: category._id,
    name: category.name,
    href: `/category/${category.slug}`,
    imageUrl: category.imageUrl,
    fallbackImage: visual.fallbackImage,
  };
};

function Tile({ item, index, firstRowOnly = false }: { item: CollectionItem; index: number; firstRowOnly?: boolean }) {
  const [src, setSrc] = useState(item.imageUrl || item.fallbackImage || "");

  return (
    <Link href={item.href} prefetch={false} className={`${styles.tile} ${firstRowOnly ? styles.firstRowOnly : ""}`}>
      <span className={styles.frame}>
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt=""
            className={styles.image}
            loading={index < 6 ? "eager" : "lazy"}
            onError={() => item.fallbackImage && src !== item.fallbackImage && setSrc(item.fallbackImage)}
          />
        ) : (
          <span className={styles.imageFallback} aria-hidden="true" />
        )}
      </span>
      <span className={styles.name}>{item.name}</span>
    </Link>
  );
}

/** "Explore the collection": a sideways-scrolling strip of rounded image tiles with the name below. */
export function CollectionShowcase({
  title = "Explore the collection",
  subtitle = "Discover our exquisite collections",
  viewAllText = "View all collections",
  viewAllHref = "/categories",
  categories = [],
  leadingItems = [],
  items,
  limit = 0,
  mobileRows = 2,
  viewAllTile = true,
  viewAllTileText = "View All",
  loading = false,
  error = null,
  className = "",
}: CollectionShowcaseProps) {
  const tiles = useMemo(() => {
    const all = items ?? [...leadingItems, ...categories.map(categoryToCollectionItem)];
    return limit > 0 ? all.slice(0, limit) : all;
  }, [items, leadingItems, categories, limit]);

  const trackRef = useRef<HTMLDivElement>(null);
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
  }, [updateArrows, tiles.length, loading]);

  const scrollBy = (dir: 1 | -1) => {
    const el = trackRef.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" });
  };

  // On phones the "View all" card sits in the last row of the 3rd column, so it is fully visible without
  // swiping. With few tiles it falls back to the last column that is used.
  const viewAllColumn = Math.max(1, Math.min(3, Math.ceil((tiles.length + 1) / mobileRows)));
  // Lower rows hold only 3 cards (ending with "View all"); every tile after the first 3 columns goes to row 1.
  const keepLowerRowsShort = mobileRows > 1 && Boolean(viewAllHref) && viewAllTile;
  const firstColumnsSlots = 3 * mobileRows - 1;

  const trackStyle ={ "--mobile-rows": mobileRows } as CSSProperties;

  return (
    <section className={`${styles.section} ${className}`} aria-label={title}>
      <Reveal>
        <div className={styles.header}>
          <div className={styles.headerTitles}>
            <h2 className={styles.title}>{title}</h2>
            {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
          </div>
          {viewAllHref && (
            <Link
              href={viewAllHref}
              prefetch={false}
              className={`${styles.viewAll} ${viewAllTile ? styles.viewAllDesktopOnly : ""}`}
            >
              <span>{viewAllText}</span>
              <ArrowRightIcon size={14} aria-hidden="true" />
            </Link>
          )}
        </div>
      </Reveal>

      {error ? (
        <p className={styles.message} role="alert">{error}</p>
      ) : !loading && tiles.length === 0 ? (
        <p className={styles.message}>No collections available at the moment.</p>
      ) : (
        <div className={styles.carousel}>
          <button
            type="button"
            className={`${styles.arrow} ${styles.arrowPrev}`}
            onClick={() => scrollBy(-1)}
            disabled={!canPrev}
            aria-label="Previous collections"
          >
            <ChevronLeftIcon size={18} />
          </button>

          <div ref={trackRef} className={styles.track} style={trackStyle} aria-busy={loading || undefined}>
            {loading
              ? Array.from({ length: SKELETON_COUNT }).map((_, i) => (
                  <div key={i} className={styles.tile} aria-hidden="true">
                    <span className={`${styles.frame} ${styles.skeleton}`} />
                    <span className={`${styles.skeletonText} ${styles.skeleton}`} />
                  </div>
                ))
              : tiles.map((item, i) => (
                  <Tile key={item.id} item={item} index={i} firstRowOnly={keepLowerRowsShort && i >= firstColumnsSlots} />
                ))}
            {!loading && viewAllHref && viewAllTile && (
              <Link
                href={viewAllHref}
                prefetch={false}
                className={`${styles.tile} ${styles.viewAllTile}`}
                style={{ "--view-all-col": viewAllColumn } as CSSProperties}
              >
                <span className={`${styles.frame} ${styles.viewAllFrame}`}>
                  <span className={styles.viewAllIcon} aria-hidden="true">
                    <ArrowRightIcon size={18} />
                  </span>
                </span>
                <span className={styles.name}>{viewAllTileText}</span>
              </Link>
            )}
          </div>

          <button
            type="button"
            className={`${styles.arrow} ${styles.arrowNext}`}
            onClick={() => scrollBy(1)}
            disabled={!canNext}
            aria-label="Next collections"
          >
            <ChevronRightIcon size={18} />
          </button>
        </div>
      )}
    </section>
  );
}
