// index.html carries default description / og:* / twitter:* tags marked
// data-seo-default for crawlers that do not run JS. react-helmet-async adds its
// own per-page tags but never removes static ones, so without this every page
// would carry two descriptions, two og:titles, etc. Called once in main.tsx
// before React renders.
export function removeStaticSeoDefaults(doc: Document = document): number {
  const nodes = doc.head.querySelectorAll("[data-seo-default]");
  nodes.forEach((node) => node.remove());
  return nodes.length;
}
