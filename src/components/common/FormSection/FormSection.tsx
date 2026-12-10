import type { ReactNode } from "react";
import styles from "./FormSection.module.css";

interface FormSectionProps {
  /** Step number shown in the gold badge; leave out for no badge. */
  step?: number;
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
}

/** Titled card that groups related form fields. Pair with <FormGrid> for aligned columns. */
export function FormSection({ step, title, description, children, className = "" }: FormSectionProps) {
  return (
    <section className={`${styles.section} ${className}`}>
      <header className={styles.header}>
        {step !== undefined && <span className={styles.step}>{step}</span>}
        <div>
          <h2 className={styles.title}>{title}</h2>
          {description && <p className={styles.description}>{description}</p>}
        </div>
      </header>
      <div className={styles.body}>{children}</div>
    </section>
  );
}

/** Responsive grid for fields: equal columns that wrap by themselves, all aligned to the top. */
export function FormGrid({ children, minColumnWidth = 260 }: { children: ReactNode; minColumnWidth?: number }) {
  return (
    <div className={styles.grid} style={{ gridTemplateColumns: `repeat(auto-fit, minmax(min(${minColumnWidth}px, 100%), 1fr))` }}>
      {children}
    </div>
  );
}
