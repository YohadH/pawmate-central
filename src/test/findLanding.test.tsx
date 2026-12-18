import type { ReactNode } from "react";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it, expect, vi, afterEach } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";

/**
 * PAW-SEO-1 — /find/:category/:city landing pages.
 *  - JSON-LD is valid JSON and cannot break out of its <script> tag
 *  - JSON-LD never carries phone / whatsapp numbers
 *  - a known category/city renders real published providers (and only those)
 *  - empty city → empty state with CTA to the questionnaire, no fake providers
 *  - unknown slug → NotFound
 *  - sitemap + taxonomy stay in sync with the canonical category list
 */

const { providers } = vi.hoisted(() => {
  const base = {
    region: "צפון",
    shortDescription: "",
    fullDescription: "",
    galleryImages: [],
    tags: [],
    serviceTypes: [],
    features: {},
    isVerified: false,
    isFeatured: false,
    isRecommendedInCity: false,
    createdAt: "2026-01-01",
  };
  return {
    providers: [
      {
        ...base,
        id: "p1",
        slug: "haifa-trainer",
        name: 'מאלף חיפה </script><b>"x"</b> & co',
        categoryId: "training",
        city: "חיפה",
        shortDescription: "אילוף כלבים תגובתיים",
        phone: "052-7654321",
        whatsapp: "972527654321",
        isPublished: true,
      },
      {
        ...base,
        id: "p2",
        slug: "hidden-trainer",
        name: "מאלף לא מפורסם",
        categoryId: "training",
        city: "חיפה",
        phone: "050-1111111",
        isPublished: false,
      },
      {
        ...base,
        id: "p3",
        slug: "tlv-trainer",
        name: "מאלף תל אביב",
        categoryId: "training",
        city: "תל-אביב",
        region: "מרכז",
        phone: "054-2222222",
        isPublished: true,
      },
      {
        ...base,
        id: "p4",
        slug: "kiryat-haim-trainer",
        name: "מאלף קריית חיים",
        categoryId: "training",
        city: "קריית חיים",
        phone: "053-3333333",
        isPublished: true,
      },
    ],
  };
});

vi.mock("@/lib/marketplaceData", () => ({
  getProvidersResult: vi.fn().mockResolvedValue({ ok: true, providers }),
  getCategories: vi.fn().mockResolvedValue([]),
  getTags: vi.fn().mockResolvedValue([]),
}));

vi.mock("@/components/Layout", () => ({
  default: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

// ProviderCard pulls CMS + wishlist contexts; the card itself is covered elsewhere.
vi.mock("@/components/ProviderCard", () => ({
  default: ({ provider }: { provider: { name: string } }) => <article data-testid="provider-card">{provider.name}</article>,
}));

import FindLandingPage from "@/pages/FindLandingPage";
import FindIndexPage from "@/pages/FindIndexPage";
import { serializeJsonLd } from "@/lib/jsonLd";
import {
  LANDING_CATEGORIES,
  LANDING_CITIES,
  buildLandingJsonLd,
  getLandingCategory,
  getLandingCity,
  providerInCity,
} from "@/lib/seoLanding";
import { getProvidersResult, type MarketplaceProvider } from "@/lib/marketplaceData";

afterEach(cleanup);

const allProviders = providers as unknown as MarketplaceProvider[];
const PHONE_PATTERN = /0\d{1,2}-?\d{7}|972\d{8,9}/;

function renderAt(path: string) {
  return render(
    <HelmetProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/find" element={<FindIndexPage />} />
          <Route path="/find/:category/:city" element={<FindLandingPage />} />
        </Routes>
      </MemoryRouter>
    </HelmetProvider>,
  );
}

async function headJsonLd(): Promise<string> {
  let body = "";
  await waitFor(() => {
    const el = document.head.querySelector('script[type="application/ld+json"]');
    if (!el) throw new Error("json-ld not mounted");
    body = el.outerHTML.replace(/^<script[^>]*>/i, "").replace(/<\/script>$/i, "");
  });
  return body;
}

describe("landing JSON-LD", () => {
  const category = getLandingCategory("training")!;
  const city = getLandingCity("haifa")!;
  const jsonLd = buildLandingJsonLd(category, city, allProviders.filter((p) => p.id === "p1"));

  it("serializes to valid JSON that round-trips, with </script> escaped", () => {
    const serialized = serializeJsonLd(jsonLd);
    expect(serialized.toLowerCase()).not.toContain("</script");
    expect(serialized).not.toMatch(/[<>&]/);
    expect(JSON.parse(serialized)).toEqual(JSON.parse(JSON.stringify(jsonLd)));
  });

  it("contains ItemList, FAQPage and BreadcrumbList", () => {
    const types = (jsonLd["@graph"] as Array<{ "@type": string }>).map((n) => n["@type"]);
    expect(types).toEqual(expect.arrayContaining(["ItemList", "FAQPage", "BreadcrumbList"]));
  });

  it("omits the ItemList when the provider list is unknown (null)", () => {
    const types = (buildLandingJsonLd(category, city, null)["@graph"] as Array<{ "@type": string }>).map((n) => n["@type"]);
    expect(types).toEqual(["BreadcrumbList", "FAQPage"]);
  });

  it("never contains phone or whatsapp numbers", () => {
    const serialized = serializeJsonLd(buildLandingJsonLd(category, city, allProviders));
    expect(serialized).not.toMatch(/telephone/i);
    expect(serialized).not.toMatch(PHONE_PATTERN);
    for (const p of allProviders) {
      expect(serialized).not.toContain(p.phone);
      if (p.whatsapp) expect(serialized).not.toContain(p.whatsapp);
    }
  });
});

describe("city matching", () => {
  it("matches spelling variants of Tel Aviv-Yafo", () => {
    const tlv = getLandingCity("tel-aviv")!;
    for (const name of ["תל אביב", "תל-אביב", "תל אביב-יפו", " תל אביב יפו "]) {
      expect(providerInCity({ city: name }, tlv)).toBe(true);
    }
    expect(providerInCity({ city: "רמת גן" }, tlv)).toBe(false);
  });
});

describe("/find/:category/:city route", () => {
  it("renders a known category/city with only published providers in that city", async () => {
    renderAt("/find/training/haifa");
    expect(screen.getByRole("heading", { level: 1, name: "מאלף כלבים בחיפה" })).toBeInTheDocument();

    await screen.findByText(/מאלף חיפה/);
    const cards = screen.getAllByTestId("provider-card").map((c) => c.textContent);
    expect(cards.some((t) => t?.includes("מאלף חיפה"))).toBe(true);
    expect(cards).not.toContain("מאלף לא מפורסם"); // unpublished
    expect(cards).not.toContain("מאלף תל אביב"); // other city, other region
    // Same-region provider appears in the "nearby" section, not the city list.
    expect(screen.getByText(/נוספים באזור צפון/)).toBeInTheDocument();
    expect(cards).toContain("מאלף קריית חיים");

    expect(screen.getByText("שאלות נפוצות")).toBeInTheDocument();

    const body = await headJsonLd();
    const parsed = JSON.parse(body);
    const itemList = parsed["@graph"].find((n: { "@type": string }) => n["@type"] === "ItemList");
    expect(itemList.itemListElement).toHaveLength(1);
    expect(itemList.itemListElement[0].item.url).toBe("https://pawmate.co.il/services/haifa-trainer");
    expect(body).not.toMatch(PHONE_PATTERN);

    await waitFor(() => {
      const canonical = document.head.querySelector('link[rel="canonical"]');
      expect(canonical?.getAttribute("href")).toBe("https://pawmate.co.il/find/training/haifa");
    });
  });

  it("shows an empty state with a questionnaire CTA and no fake providers", async () => {
    renderAt("/find/boarding/haifa");
    const empty = await screen.findByTestId("find-empty-state");
    expect(screen.queryAllByTestId("provider-card")).toHaveLength(0);
    expect(empty.querySelector('a[href="/dog-profile"]')).not.toBeNull();
  });

  it("provider fetch failure → graceful error state and no ItemList in JSON-LD", async () => {
    // e.g. the live DB returning 42703 (missing column) → getProvidersResult {ok:false}.
    vi.mocked(getProvidersResult).mockResolvedValueOnce({ ok: false, error: { code: "42703" } });
    renderAt("/find/training/haifa");
    expect(await screen.findByRole("alert")).toHaveTextContent("לא הצלחנו לטעון את נותני השירות");
    expect(screen.queryAllByTestId("provider-card")).toHaveLength(0);
    expect(screen.queryByTestId("find-empty-state")).toBeNull();
    const parsed = JSON.parse(await headJsonLd());
    const types = parsed["@graph"].map((n: { "@type": string }) => n["@type"]);
    expect(types).not.toContain("ItemList");
    expect(types).toEqual(expect.arrayContaining(["BreadcrumbList", "FAQPage"]));
  });

  it("a thrown provider fetch also ends in the error state", async () => {
    vi.mocked(getProvidersResult).mockRejectedValueOnce(new Error("network"));
    renderAt("/find/training/haifa");
    expect(await screen.findByRole("alert")).toBeInTheDocument();
  });

  it.each(["/find/unknown-cat/haifa", "/find/training/atlantis"])("unknown slug %s renders NotFound", async (path) => {
    renderAt(path);
    expect(screen.getByText("404")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: /מאלף כלבים/ })).toBeNull();
  });

  it("/find index links every category × city combination", () => {
    renderAt("/find");
    for (const category of LANDING_CATEGORIES) {
      for (const city of LANDING_CITIES) {
        expect(document.querySelector(`a[href="/find/${category.slug}/${city.slug}"]`)).not.toBeNull();
      }
    }
  });
});

describe("taxonomy + sitemap sync", () => {
  const here = dirname(fileURLToPath(import.meta.url));
  const root = resolve(here, "../..");

  it("landing categories are exactly the 8 seeded marketplace categories", () => {
    const seed = readFileSync(resolve(root, "supabase/seed/pawmate-categories.sql"), "utf8");
    const seeded = [...seed.matchAll(/^\s*\('([a-z-]+)',/gm)].map((m) => m[1]);
    expect(seeded).toHaveLength(8);
    expect(LANDING_CATEGORIES.map((c) => c.slug).sort()).toEqual([...seeded].sort());
  });

  it("public/sitemap.xml lists /find and every combination", () => {
    const sitemap = readFileSync(resolve(root, "public/sitemap.xml"), "utf8");
    expect(sitemap).toContain("<loc>https://pawmate.co.il/find</loc>");
    for (const category of LANDING_CATEGORIES) {
      for (const city of LANDING_CITIES) {
        expect(sitemap).toContain(`<loc>https://pawmate.co.il/find/${category.slug}/${city.slug}</loc>`);
      }
    }
  });
});
