import styles from "./SpecList.module.css";

export interface SpecItem {
  label: string;
  value?: string | number | null;
  /** Span the full row (good for long values). */
  wide?: boolean;
}

interface SpecListProps {
  title?: string;
  items: SpecItem[];
  className?: string;
}

/** Reusable, auto-adjusting label/value card grid. Empty values are skipped. */
export default function SpecList({ title, items, className }: SpecListProps) {
  const rows = items.filter((i) => String(i.value ?? "").trim());
  if (rows.length === 0) return null;
  return (
    <section className={`${styles.box} ${className ?? ""}`}>
      {title && <h4 className={styles.title}>{title}</h4>}
      <dl className={styles.grid}>
        {rows.map((i) => (
          <div key={i.label} className={`${styles.item} ${i.wide ? styles.wide : ""}`}>
            <dt className={styles.label}>{i.label}</dt>
            <dd className={styles.value}>{i.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
