import styles from "./DeveloperCredit.module.css";

export type DeveloperCreditProps = {
  /** Company that built and looks after the website. */
  name?: string;
  /** Text before the company name. */
  label?: string;
  /** Company website. Leave empty to show the name as plain text. */
  href?: string;
  className?: string;
};

/** One line of text for the footer: "Designed & maintained by <company>". */
export function DeveloperCredit({
  name = "Gandiva TechServices",
  label = "Designed & maintained by",
  href,
  className = "",
}: DeveloperCreditProps) {
  return (
    <p className={`${styles.credit} ${className}`}>
      {label}{" "}
      {href ? (
        <a href={href} target="_blank" rel="noopener noreferrer" className={styles.link}>
          {name}
        </a>
      ) : (
        <span>{name}</span>
      )}
    </p>
  );
}
