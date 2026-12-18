import sanitizeHtml from "sanitize-html";

/** True when the text contains HTML tags (a description saved from a rich-text editor) rather than plain text. */
export function looksLikeHtml(text: string): boolean {
  return /<\/?[a-z][a-z0-9]*(\s[^>]*)?>/i.test(text);
}

/**
 * Cleans HTML written by a merchant so it is safe to show on the page: only simple text formatting is kept
 * (paragraphs, headings, lists, bold / italic, links); scripts, styles, event handlers and unknown tags are removed.
 * Works on the server and in the browser.
 */
export function sanitizeRichText(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: [
      "p", "br", "hr", "div", "span",
      "h2", "h3", "h4", "h5", "h6",
      "strong", "b", "em", "i", "u", "s", "sub", "sup",
      "ul", "ol", "li", "blockquote",
      "a",
    ],
    allowedAttributes: { a: ["href", "title", "target", "rel"] },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    allowProtocolRelative: false,
    // Page already has an h1 (the product name) and an h2 for each section, so editor headings sit one level lower.
    transformTags: {
      h1: "h2",
      a: (tagName, attribs) => ({
        tagName,
        attribs: {
          ...attribs,
          ...(attribs.target === "_blank" ? { rel: "noopener noreferrer" } : {}),
        },
      }),
    },
  });
}
