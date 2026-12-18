"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import Link from "next/link";
import { ArrowRightIcon, CheckIcon } from "components/icons";
import styles from "./FeatureBanner.module.css";

export type FeatureBannerProps = {
  eyebrow?: string;
  title: string;
  /** Short line under the title ("Bring your dream to life"). */
  subtitle?: string;
  /** Longer text under the subtitle. */
  description?: string;
  /** Background image. */
  imageSrc: string;
  imageAlt?: string;
  /** Where the picture's subject sits, as a CSS object-position ("60% 45%"), so it stays in view when cropped. */
  imagePosition?: string;
  ctaText: string;
  ctaHref: string;
  /** Short selling points shown with a tick. */
  points?: string[];
  className?: string;
};

/**
 * Full-width promo banner: picture edge to edge with the text lined up with the page content.
 * Fades in and drifts slightly as it scrolls into view. Put it outside the page container.
 */
export function FeatureBanner({
  eyebrow,
  title,
  subtitle,
  description,
  imageSrc,
  imageAlt = "",
  imagePosition = "center",
  ctaText,
  ctaHref,
  points = [],
  className = "",
}: FeatureBannerProps) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let ticking = false;

    // Picture drifts a little against the scroll (parallax)
    const update = () => {
      ticking = false;
      const rect = el.getBoundingClientRect();
      const progress = (window.innerHeight - rect.top) / (window.innerHeight + rect.height);
      el.style.setProperty("--shift", `${(progress - 0.5) * 60}px`);
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };
    if (!reduce) {
      update();
      window.addEventListener("scroll", onScroll, { passive: true });
    }

    // Text and picture play their entrance the first time the banner is on screen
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

    return () => {
      window.removeEventListener("scroll", onScroll);
      io.disconnect();
    };
  }, []);

  return (
    <section ref={ref} className={`${styles.banner} ${className}`} aria-label={title}>
      <div className={styles.media}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageSrc}
          alt={imageAlt}
          className={styles.image}
          style={{ objectPosition: imagePosition }}
          loading="lazy"
        />
      </div>
      <div className={styles.overlay} aria-hidden="true" />

      <div className={styles.inner}>
        <div className={styles.content}>
          {eyebrow && <span className={styles.eyebrow}>{eyebrow}</span>}
          <h2 className={styles.title}>{title}</h2>
          {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
          {description && <p className={styles.description}>{description}</p>}

          {points.length > 0 && (
            <ul className={styles.points}>
              {points.map((point, i) => (
                <li key={point} className={styles.point} style={{ "--i": i } as CSSProperties}>
                  <CheckIcon size={15} className={styles.pointIcon} aria-hidden="true" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          )}

          <Link href={ctaHref} className={styles.cta}>
            <span>{ctaText}</span>
            <ArrowRightIcon size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
