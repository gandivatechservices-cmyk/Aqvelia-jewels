"use client";

import { useEffect, useId, useRef, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import { ArrowRightIcon } from "components/icons";
import styles from "./SplitFeature.module.css";

export type SplitFeatureDetail = {
  /** Short heading, e.g. "Cut". */
  label: string;
  /** One line under it. */
  text: string;
};

export type SplitFeatureProps = {
  eyebrow?: string;
  /** Main heading. Use <br /> to choose where the line breaks. */
  title: ReactNode;
  description?: string;
  /** Small facts shown in a grid under the description (e.g. the 4Cs of a diamond). */
  details?: SplitFeatureDetail[];
  imageSrc: string;
  imageAlt?: string;
  /** Where the picture's subject sits, as a CSS object-position, so it stays in view when cropped. */
  imagePosition?: string;
  ctaText?: string;
  ctaHref?: string;
  /** Picture on the right instead of the left (wide screens). */
  reverse?: boolean;
  /** "dark" (default) or "light" text panel. */
  tone?: "dark" | "light";
  className?: string;
};

/**
 * Full-width section: a picture on one half and a text panel on the other, stacked on phones.
 * Plays a reveal the first time it scrolls into view. Put it outside the page container.
 */
export function SplitFeature({
  eyebrow,
  title,
  description,
  details = [],
  imageSrc,
  imageAlt = "",
  imagePosition = "center",
  ctaText,
  ctaHref,
  reverse = false,
  tone = "dark",
  className = "",
}: SplitFeatureProps) {
  const ref = useRef<HTMLElement>(null);
  const headingId = useId();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.setAttribute("data-visible", "true");
          io.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section
      ref={ref}
      aria-labelledby={headingId}
      className={[styles.section, reverse ? styles.reverse : "", tone === "light" ? styles.light : "", className].join(" ")}
    >
      <div className={styles.media}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={imageSrc} alt={imageAlt} className={styles.image} style={{ objectPosition: imagePosition }} loading="lazy" />
      </div>

      <div className={styles.panel}>
        <div className={styles.content}>
          {eyebrow && <span className={styles.eyebrow}>{eyebrow}</span>}
          <h2 id={headingId} className={styles.title}>
            {title}
          </h2>
          {description && <p className={styles.description}>{description}</p>}

          {details.length > 0 && (
            <dl className={styles.details}>
              {details.map((detail, i) => (
                <div key={detail.label} className={styles.detail} style={{ "--i": i } as CSSProperties}>
                  <dt className={styles.detailLabel}>{detail.label}</dt>
                  <dd className={styles.detailText}>{detail.text}</dd>
                </div>
              ))}
            </dl>
          )}

          {ctaText && ctaHref && (
            <Link href={ctaHref} className={styles.cta}>
              <span>{ctaText}</span>
              <ArrowRightIcon size={16} aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
