"use client";

import Link from "next/link";
import { memo } from "react";
import { IMAGES } from "../../../constants/images";
import { Breadcrumb } from "../../ui/Breadcrumb";
import type { TopContentCardProps } from "./types";
import styles from "./TopContentCard.module.css";

/**
 * Page hero used on every inner page.
 * Split (default): text on the left with the breadcrumb on top, image on the right.
 * Overlay: dark banner with centered text over the image.
 */
export const TopContentCard = memo(function TopContentCard({
  eyebrow,
  title,
  subtitle,
  image = IMAGES.jewelry.heroModel,
  imageAlt,
  breadcrumbs,
  badge,
  actions,
  cta,
  ariaLabel,
  className = "",
  children,
  align = "center",
  size = "md",
  variant = "split",
}: TopContentCardProps) {
  const computedAriaLabel =
    ariaLabel || (typeof title === "string" ? title : "Hero Banner");
  const hasBreadcrumbs = Boolean(breadcrumbs && breadcrumbs.length > 0);

  if (variant === "split") {
    return (
      <section className={`${styles.heroSplit} ${className}`} aria-label={computedAriaLabel}>
        <div className={styles.splitContent}>
          {hasBreadcrumbs && (
            <div className={styles.splitTop}>
              <Breadcrumb items={breadcrumbs!} />
            </div>
          )}
          <div className={styles.splitBody}>
            {eyebrow && <span className={styles.splitEyebrow}>{eyebrow}</span>}
            <h1 className={styles.splitTitle}>{title}</h1>
            {subtitle && <p className={styles.splitSubtitle}>{subtitle}</p>}
            {(badge || actions) && (
              <div className={styles.splitMeta}>
                {badge}
                {actions}
              </div>
            )}
            {cta && (
              <Link href={cta.href} className={styles.splitCta}>
                {cta.label}
              </Link>
            )}
            {children}
          </div>
        </div>
        <div className={styles.splitMedia}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={image}
            alt={imageAlt || (typeof title === "string" ? title : "Hero Image")}
            className={styles.splitImage}
            loading="eager"
          />
        </div>
      </section>
    );
  }

  return (
    <section
      className={`${styles.heroBanner} ${styles[size]} ${className}`}
      aria-label={computedAriaLabel}
    >
      {/* Background Photography */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={image}
        alt={imageAlt || (typeof title === "string" ? title : "Hero Background")}
        className={styles.heroBg}
      />

      {/* Luxury Dark Radial Gradient Overlay */}
      <div className={styles.heroOverlay} />

      {/* Hero Foreground Content */}
      <div className={`${styles.heroContent} ${styles[align]}`}>
        {hasBreadcrumbs && (
          <div className={styles.overlayBreadcrumbs}>
            <Breadcrumb items={breadcrumbs!} tone="light" />
          </div>
        )}

        {eyebrow && <span className={styles.heroEyebrow}>{eyebrow}</span>}

        <h1 className={styles.heroTitle}>{title}</h1>

        {subtitle && <p className={styles.heroSubtitle}>{subtitle}</p>}

        {(badge || actions) && (
          <div className={styles.metaRow}>
            {badge}
            {actions}
          </div>
        )}

        {children}
      </div>
    </section>
  );
});
