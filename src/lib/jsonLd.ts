// Serialize a JSON-LD object for safe embedding as the text child of a
// <script type="application/ld+json"> tag.
//
// React HTML-entity-escapes text children of <script> the same as any text
// node, but browsers do NOT HTML-decode <script> textContent — so any raw <, >
// or & in the JSON would either (a) be entity-escaped into &lt;/&amp; (breaking
// JSON.parse in serialized/prerendered HTML) or (b) survive raw and let a
// "</script" sequence close the tag early. Escaping these three characters to
// their \uXXXX form keeps the value identical after JSON.parse and makes
// tag-breakout impossible. Quotes are already escaped by JSON.stringify.
// (Ported from branch paw-seo-prerender.)
export const serializeJsonLd = (jsonLd: Record<string, unknown>): string =>
  JSON.stringify(jsonLd)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026");
