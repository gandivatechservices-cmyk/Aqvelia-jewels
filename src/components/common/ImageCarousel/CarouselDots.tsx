import styles from "./ImageCarousel.module.css";

export interface CarouselDotsProps {
  count: number;
  active: number;
  onSelect: (index: number) => void;
  /** Max dots shown */
  max?: number;
  label?: string;
  className?: string;
}

/** Animated pagination dots: the active one stretches into a pill. */
export function CarouselDots({ count, active, onSelect, max = 6, label = "Images", className = "" }: CarouselDotsProps) {
  if (count < 2) return null;
  const shown = Math.min(count, max);
  const current = Math.min(active, shown - 1);
  return (
    <div className={`${styles.dots} ${className}`} role="tablist" aria-label={label}>
      {Array.from({ length: shown }, (_, i) => (
        <button
          key={i}
          type="button"
          role="tab"
          aria-selected={i === current}
          aria-label={`Show image ${i + 1}`}
          className={`${styles.dot} ${i === current ? styles.dotActive : ""}`}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onSelect(i);
          }}
        />
      ))}
    </div>
  );
}
