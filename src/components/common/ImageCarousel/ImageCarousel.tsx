"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { CarouselDots } from "./CarouselDots";
import styles from "./ImageCarousel.module.css";

export interface ImageCarouselProps {
  images: string[];
  alt: string;
  /** Fallback shown if an image fails to load */
  fallback: string;
  /** Load the first image right away */
  priority?: boolean;
  /** Wrap each slide image (e.g. in a Link) */
  renderSlide?: (img: ReactNode) => ReactNode;
  /** Controlled mode: pass both to render the dots yourself (e.g. below the picture) */
  activeIndex?: number;
  onActiveChange?: (index: number) => void;
  /** Show the built-in dots over the picture (default when not controlled) */
  showDots?: boolean;
  maxDots?: number;
}

export function ImageCarousel({
  images,
  alt,
  fallback,
  priority = false,
  renderSlide,
  activeIndex,
  onActiveChange,
  showDots,
  maxDots = 6,
}: ImageCarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [innerActive, setInnerActive] = useState(0);
  const controlled = activeIndex !== undefined;
  const active = controlled ? activeIndex : innerActive;
  const imagesKey = images.join("|");

  const onScroll = useCallback(() => {
    const el = trackRef.current;
    if (!el || !el.clientWidth) return;
    const i = Math.round(el.scrollLeft / el.clientWidth);
    setInnerActive(i);
    onActiveChange?.(i);
  }, [onActiveChange]);

  // Dots (or any outside control) changed the index: slide to it.
  useEffect(() => {
    const el = trackRef.current;
    if (!el || !el.clientWidth) return;
    if (Math.round(el.scrollLeft / el.clientWidth) !== active) {
      el.scrollTo({ left: active * el.clientWidth, behavior: "smooth" });
    }
  }, [active]);

  useEffect(() => {
    trackRef.current?.scrollTo({ left: 0 });
    setInnerActive(0);
    onActiveChange?.(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imagesKey]);

  const dotsInside = showDots ?? !controlled;

  return (
    <div className={styles.root}>
      <div ref={trackRef} className={styles.track} onScroll={onScroll}>
        {images.map((src, i) => {
          const img = (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={src}
              alt={i === 0 ? alt : `${alt} - view ${i + 1}`}
              className={styles.image}
              loading={priority && i === 0 ? "eager" : "lazy"}
              fetchPriority={priority && i === 0 ? "high" : "auto"}
              decoding="async"
              draggable={false}
              onError={(e) => {
                (e.target as HTMLImageElement).src = fallback;
              }}
            />
          );
          return (
            <div key={`${src}-${i}`} className={styles.slide}>
              {renderSlide ? renderSlide(img) : img}
            </div>
          );
        })}
      </div>

      {dotsInside && (
        <CarouselDots
          count={images.length}
          active={active}
          max={maxDots}
          label="Product images"
          className={styles.dotsOverlay}
          onSelect={(i) => {
            setInnerActive(i);
            trackRef.current?.scrollTo({ left: i * (trackRef.current?.clientWidth ?? 0), behavior: "smooth" });
          }}
        />
      )}
    </div>
  );
}
