import type { ReactNode } from "react";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

/** Underlined text link under the title, e.g. "Explore the pieces ↓". */
export interface TopContentCardCta {
  label: ReactNode;
  /** Link or in-page anchor ("#products"). */
  href: string;
}

export interface TopContentCardProps {
  /** Small uppercase label above the title */
  eyebrow?: ReactNode;
  /** Main heading title */
  title: ReactNode;
  /** Subtitle or description text */
  subtitle?: ReactNode;
  /** Hero image URL */
  image?: string;
  /** Alt text for the image */
  imageAlt?: string;
  /** Optional breadcrumbs */
  breadcrumbs?: BreadcrumbItem[];
  /** Optional badge or chip */
  badge?: ReactNode;
  /** Optional actions */
  actions?: ReactNode;
  /** Optional underlined link under the title (usually scrolls to the content below) */
  cta?: TopContentCardCta;
  /** Aria label for the section */
  ariaLabel?: string;
  /** Custom class name */
  className?: string;
  /** Optional children rendered within content container */
  children?: ReactNode;
  /** Content alignment (overlay variant only): 'center' (default) or 'left' */
  align?: "center" | "left";
  /**
   * Layout variant. "split" (default): content on the left, image on the right.
   * "overlay": dark banner with the image behind centered text.
   */
  variant?: "overlay" | "split";
  /** Height size variant (overlay variant only) */
  size?: "sm" | "md" | "lg";
}
