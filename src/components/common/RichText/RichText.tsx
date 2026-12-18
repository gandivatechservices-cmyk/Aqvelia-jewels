import { looksLikeHtml, sanitizeRichText } from "utility/safeHtml";
import styles from "./RichText.module.css";

export type RichTextProps = {
  /** Plain text or HTML (for example a description saved from a rich-text editor). */
  html: string;
  className?: string;
};

/**
 * Shows merchant-written text. HTML is cleaned first and shown as formatted content (paragraphs, headings,
 * lists, bold...); plain text keeps its line breaks.
 */
export function RichText({ html, className = "" }: RichTextProps) {
  if (!looksLikeHtml(html)) {
    return <div className={`${styles.richText} ${styles.plain} ${className}`}>{html}</div>;
  }
  return (
    <div
      className={`${styles.richText} ${className}`}
      dangerouslySetInnerHTML={{ __html: sanitizeRichText(html) }}
    />
  );
}
