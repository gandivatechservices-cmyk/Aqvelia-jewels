import { Container } from "../../layout/Container";
import { Breadcrumb } from "../../ui/Breadcrumb";
import type { BreadcrumbItem } from "../../ui/Breadcrumb/types";
import styles from "./BreadcrumbBar.module.css";

export type BreadcrumbBarProps = {
  items: BreadcrumbItem[];
  /** Container width; match the page content below it. */
  size?: "default" | "narrow" | "wide";
  className?: string;
};

/**
 * Breadcrumb row for pages that have no hero banner (e.g. product details): full width, with the trail
 * lined up with the page content and the same spacing as the hero breadcrumb.
 */
export function BreadcrumbBar({ items, size = "default", className = "" }: BreadcrumbBarProps) {
  return (
    <div className={`${styles.bar} ${className}`}>
      <Container size={size}>
        <Breadcrumb items={items} />
      </Container>
    </div>
  );
}
