import type { ReactNode } from "react";

export type BreadcrumbItem = {
  label: ReactNode;
  href?: string;
};

export type BreadcrumbProps = {
  items: BreadcrumbItem[];
  /** Shown between items. Defaults to "/". */
  separator?: ReactNode;
  /** "light" for dark backgrounds. */
  tone?: "default" | "light";
  className?: string;
};
