import sanitizeHtml from "sanitize-html";

/**
 * The single allowlist for stored content. Every write passes through it
 * (editor saves and file imports), so stored HTML is always safe to render.
 */
export function sanitizeContent(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: [
      "p", "h1", "h2", "h3", "strong", "em", "u", "s", "a",
      "ul", "ol", "li", "blockquote", "code", "pre", "hr", "br",
    ],
    allowedAttributes: { a: ["href", "target", "rel"], ol: ["start"] },
    allowedSchemes: ["http", "https", "mailto"],
    allowProtocolRelative: false,
    transformTags: {
      b: "strong",
      i: "em",
      del: "s",
      h4: "h3",
      h5: "h3",
      h6: "h3",
      // The editor has no tables: keep each cell's text as its own paragraph.
      td: "p",
      th: "p",
      a: sanitizeHtml.simpleTransform("a", { target: "_blank", rel: "noopener noreferrer nofollow" }),
    },
  });
}
