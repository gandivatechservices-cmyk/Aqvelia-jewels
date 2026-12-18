import Link from "next/link";
import type { BreadcrumbProps } from "./types";
import styles from "./Breadcrumb.module.css";

/**
 * Slash-separated trail ("Home / Shop / Rings / Ring 444"). The last item is the current page.
 * Use `tone="light"` on dark backgrounds.
 */
export function Breadcrumb({ items, separator = "/", tone = "default", className = "" }: BreadcrumbProps) {
  return (
    <nav aria-label="Breadcrumb" className={`${styles.nav} ${tone === "light" ? styles.light : ""} ${className}`}>
      <ol className={styles.list}>
        {items.map((item, index) => {
          const isLast = index === items.length - 1;

          return (
            <li key={index} className={styles.item}>
              {index > 0 && <span className={styles.separator} aria-hidden="true">{separator}</span>}
              {isLast || !item.href ? (
                <span className={styles.current} aria-current={isLast ? "page" : undefined}>
                  {item.label}
                </span>
              ) : (
                <Link href={item.href} className={styles.link}>
                  {item.label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
