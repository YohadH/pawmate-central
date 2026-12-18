import { describe, it, expect, afterEach } from "vitest";
import { render, waitFor, cleanup } from "@testing-library/react";
import { HelmetProvider } from "react-helmet-async";
import SEOHead from "./SEOHead";

// Regression test for the JSON-LD <script> escaping bug (ported from branch
// paw-seo-prerender, PAW-SEO-1).
//
// react-helmet-async puts the JSON string child of <script type="application/ld+json">
// into the DOM. Anything that serializes that DOM back to HTML (a prerender step,
// a crawler that renders JS and snapshots the page) produces the string a search /
// AI-answer engine then runs JSON.parse on. A provider name/description containing
// < > or & (or a "</script>" substring) must neither break out of the tag nor make
// the serialized body unparseable.

afterEach(cleanup);

const jsonLd: Record<string, unknown> = {
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  name: 'כלב & חתול "מרכז הטיפוח" <VIP> </script>',
  description: 'ספר: "הכי טוב" & יותר <מכולם>',
};

async function getSerializedScript(): Promise<string> {
  render(
    <HelmetProvider>
      <SEOHead title="t" jsonLd={jsonLd} />
    </HelmetProvider>,
  );
  await waitFor(() => {
    const el = document.head.querySelector('script[type="application/ld+json"]');
    if (!el) throw new Error("json-ld script not yet mounted");
  });
  const el = document.head.querySelector('script[type="application/ld+json"]') as HTMLScriptElement;
  return el.outerHTML;
}

function extractScriptBody(serializedScript: string): string {
  const match = serializedScript.match(/<script[^>]*>([\s\S]*)<\/script>/i);
  if (!match) throw new Error(`no script body found in:\n${serializedScript}`);
  return match[1];
}

describe("SEOHead JSON-LD escaping", () => {
  it("serialized <script> body is valid JSON that round-trips to the original object", async () => {
    const body = extractScriptBody(await getSerializedScript());
    let parsed: unknown;
    expect(() => {
      parsed = JSON.parse(body);
    }, `serialized JSON-LD script body was not valid JSON:\n${body}`).not.toThrow();
    expect(parsed).toEqual(jsonLd);
  });

  it("serialized <script> body contains no raw <, > or & (tag-breakout / entity-safe)", async () => {
    const body = extractScriptBody(await getSerializedScript());
    expect(body).not.toContain("<");
    expect(body).not.toContain(">");
    expect(body).not.toContain("&");
    expect(body.toLowerCase()).not.toContain("</script");
  });
});
