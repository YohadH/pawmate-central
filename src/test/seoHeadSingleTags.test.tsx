import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { cleanup, render, waitFor } from "@testing-library/react";
import { HelmetProvider } from "react-helmet-async";

import SEOHead from "@/components/SEOHead";
import { removeStaticSeoDefaults } from "@/lib/seoDefaults";

/**
 * PAW-SEO-1 review fix 1 — one canonical (and one of each SEO tag) per page.
 * Loads the real index.html <head>, runs the same boot cleanup main.tsx runs,
 * renders SEOHead like the homepage does, and counts tags.
 */

const here = dirname(fileURLToPath(import.meta.url));
const indexHtml = readFileSync(resolve(here, "../../index.html"), "utf8");

beforeEach(() => {
  const parsed = new DOMParser().parseFromString(indexHtml, "text/html");
  document.head.innerHTML = parsed.head.innerHTML;
});
afterEach(() => {
  cleanup();
  document.head.innerHTML = "";
});

const count = (selector: string) => document.head.querySelectorAll(selector).length;

describe("static head vs Helmet", () => {
  it("index.html has no static canonical, og:url or robots", () => {
    expect(indexHtml).not.toMatch(/rel="canonical"/);
    expect(indexHtml).not.toMatch(/property="og:url"/);
    expect(indexHtml).not.toMatch(/name="robots"/);
  });

  it("homepage ends up with exactly one canonical, description, og/twitter tag and title", async () => {
    expect(removeStaticSeoDefaults()).toBeGreaterThan(0);
    render(
      <HelmetProvider>
        <SEOHead title="דף הבית" description="d" canonical="/" />
      </HelmetProvider>,
    );
    await waitFor(() => expect(count('link[rel="canonical"]')).toBe(1));
    expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe("https://pawmate.co.il/");
    for (const sel of [
      'meta[name="description"]',
      'meta[property="og:url"]',
      'meta[property="og:title"]',
      'meta[property="og:description"]',
      'meta[property="og:image"]',
      'meta[name="twitter:title"]',
      'meta[name="twitter:description"]',
      "title",
    ]) {
      expect(count(sel), sel).toBe(1);
    }
    expect(count('meta[name="robots"]')).toBe(0);
    expect(document.title).toBe("דף הבית | PAWMATE");
  });

  it("a noindex page gets a single robots tag", async () => {
    removeStaticSeoDefaults();
    render(
      <HelmetProvider>
        <SEOHead title="x" noindex />
      </HelmetProvider>,
    );
    await waitFor(() => expect(count('meta[name="robots"]')).toBe(1));
  });
});
