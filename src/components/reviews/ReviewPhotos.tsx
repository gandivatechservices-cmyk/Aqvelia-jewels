"use client";

import { useState } from "react";
import { ProductImageLightbox } from "../common/ProductImageLightbox";
import styles from "./ReviewPhotos.module.css";

type ReviewPhotosProps = {
  photos: string[];
  /** Who posted them, for the alt text and the viewer title. */
  reviewer: string;
  /** "strip": a row of small thumbnails. "cover": one large photo with a "+N" badge for the rest. */
  variant?: "strip" | "cover";
  /** Most thumbnails shown in a strip; the last one says how many more there are. */
  max?: number;
  className?: string;
};

/** A review's photos; clicking one opens it full size, with zoom and next/previous. */
export function ReviewPhotos({ photos: allPhotos, reviewer, variant = "strip", max = 4, className = "" }: ReviewPhotosProps) {
  const [openAt, setOpenAt] = useState<number | null>(null);
  // Photos that fail to load (e.g. deleted from storage) are dropped, so no broken picture is shown.
  const [failed, setFailed] = useState<string[]>([]);
  const markFailed = (url: string) => setFailed((list) => (list.includes(url) ? list : [...list, url]));
  const photos = allPhotos.filter((url) => !failed.includes(url));
  if (photos.length === 0) return null;

  const viewer =
    openAt !== null ? (
      <ProductImageLightbox isOpen onClose={() => setOpenAt(null)} images={photos} initialIndex={openAt} title={`Photos from ${reviewer}`} />
    ) : null;

  if (variant === "cover") {
    return (
      <>
        <button type="button" className={`${styles.cover} ${className}`} onClick={() => setOpenAt(0)} aria-label={`View photos from ${reviewer}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={photos[0]}
            alt={`Photo from ${reviewer}'s review`}
            className={styles.image}
            loading="lazy"
            decoding="async"
            onError={() => markFailed(photos[0])}
          />
          {photos.length > 1 && <span className={styles.more}>+{photos.length - 1}</span>}
        </button>
        {viewer}
      </>
    );
  }

  const shown = photos.slice(0, max);
  const hidden = photos.length - shown.length;
  return (
    <>
      <ul className={`${styles.strip} ${className}`} aria-label={`Photos from ${reviewer}`}>
        {shown.map((url, index) => {
          const isLast = index === shown.length - 1 && hidden > 0;
          return (
            <li key={url + index}>
              <button
                type="button"
                className={styles.thumb}
                onClick={() => setOpenAt(index)}
                aria-label={isLast ? `View all ${photos.length} photos` : `View photo ${index + 1} of ${photos.length}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt="" className={styles.image} loading="lazy" decoding="async" onError={() => markFailed(url)} />
                {isLast && <span className={styles.moreOverlay}>+{hidden}</span>}
              </button>
            </li>
          );
        })}
      </ul>
      {viewer}
    </>
  );
}
