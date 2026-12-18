import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

// PAW-SEO-1 reveal-gate regression guard (ported from paw-seo-prerender).
//
// ProviderPage builds a LocalBusiness JSON-LD object (`providerJsonLd`) that is
// crawlable with no runtime reveal state, so it must never carry the provider phone
// number — doing so would bypass PAW-REVEAL-TRACK's explicit, server-logged reveal
// gate. Source-level invariant: the JSON-LD builder block has no `telephone` key and
// does not reference `provider.phone`. The reveal-gated phone displays live OUTSIDE
// this block and are intentionally untouched.

const here = dirname(fileURLToPath(import.meta.url));
const providerPageSrc = readFileSync(resolve(here, "../pages/ProviderPage.tsx"), "utf8");

function extractJsonLdBlock(src: string): string {
  const start = src.indexOf("const providerJsonLd");
  expect(start).toBeGreaterThan(-1);
  const end = src.indexOf("\n  };", start);
  expect(end).toBeGreaterThan(start);
  return src.slice(start, end);
}

describe("ProviderPage JSON-LD reveal-gate leak guard", () => {
  it("providerJsonLd block never emits a telephone key", () => {
    expect(extractJsonLdBlock(providerPageSrc)).not.toMatch(/telephone\s*:/);
  });

  it("providerJsonLd block never references provider.phone or whatsapp", () => {
    const block = extractJsonLdBlock(providerPageSrc);
    expect(block).not.toContain("provider.phone");
    expect(block).not.toContain("provider.whatsapp");
  });

  it("providerJsonLd still emits SEO discoverability fields (no over-strip)", () => {
    const block = extractJsonLdBlock(providerPageSrc);
    expect(block).toContain('"@type": "LocalBusiness"');
    expect(block).toContain("name: provider.name");
    expect(block).toContain("url:");
  });
});
