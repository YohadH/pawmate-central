import type { ReactNode } from "react";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";

/**
 * PAW-LEADS-1 — the pages record a lead at reveal / WhatsApp without double counting,
 * attach the dog summary, add the Hebrew dog line to the WhatsApp greeting, and never
 * block contact when lead recording fails.
 */

const { provider, matchResult, dogProfile } = vi.hoisted(() => ({
  provider: {
    id: "prov-42",
    slug: "dani-dog-trainer",
    name: "דני המאלף",
    categoryId: "training",
    city: "תל אביב",
    region: "מרכז",
    phone: "050-1234567",
    whatsapp: "972501234567",
    shortDescription: "מאלף מוסמך",
    fullDescription: "מאלף מוסמך",
    tags: [],
    isVerified: true,
    isPublished: true,
    featureAccess: {},
  },
  matchResult: {
    provider_id: "prov-42",
    dog_profile_id: "dog-1",
    score: 88,
    reasons: ["התאמה לגודל"],
    warnings: [],
    recommended_next_action: "",
  },
  dogProfile: {
    id: "dog-1",
    dogName: "רקסי",
    ownerName: "ישראל ישראלי",
    city: "תל אביב",
    breed: "לברדור",
    age: "2",
    size: "large",
    energy_level: "high",
    notes: "",
    createdAt: "2026-12-01T10:00:00Z",
  },
}));

vi.mock("@/lib/marketplaceData", () => ({
  getDogProfiles: vi.fn().mockResolvedValue([dogProfile]),
  getProviders: vi.fn().mockResolvedValue([provider]),
  getProviderBySlug: vi.fn().mockResolvedValue(provider),
  getCategories: vi.fn().mockResolvedValue([{ id: "training", slug: "training", name: "אילוף" }]),
  getTags: vi.fn().mockResolvedValue([]),
  getProviderStats: vi.fn().mockResolvedValue({ views: 0, phoneClicks: 0, whatsappClicks: 0 }),
  trackEvent: vi.fn().mockResolvedValue(undefined),
  logProviderInteraction: vi.fn().mockResolvedValue(undefined),
  providerHasFeature: () => false,
}));

// leads.ts reads the dog profile through the legacy module directly.
vi.mock("@/lib/marketplace/legacy", () => ({
  getDogProfiles: vi.fn().mockResolvedValue([dogProfile]),
}));

vi.mock("@/lib/matchEngine", () => ({ matchProviders: () => [matchResult] }));
vi.mock("@/components/Layout", () => ({ default: ({ children }: { children: ReactNode }) => <div>{children}</div> }));

import MatchResultsPage from "@/pages/MatchResultsPage";
import ProviderPage from "@/pages/ProviderPage";
import { __setRecordLeadRpcForTests } from "@/lib/leads";

const waLinks = () => Array.from(document.querySelectorAll<HTMLAnchorElement>('a[href*="wa.me"]'));
const DOG_LINE = "על הכלב: לברדור · גודל גדול · גיל 2 · אנרגיה גבוהה";

describe("MatchResultsPage lead recording", () => {
  beforeEach(() => window.localStorage.clear());

  const renderPage = () =>
    render(
      <MemoryRouter initialEntries={["/match?profileId=dog-1&category=training"]}>
        <MatchResultsPage />
      </MemoryRouter>,
    );

  it("reveal records ONE lead with the dog summary; the following WhatsApp click does not add a second call", async () => {
    const rpc = vi.fn().mockResolvedValue("lead-1");
    __setRecordLeadRpcForTests(rpc);
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: /הצג מספר של דני המאלף/ }));
    await waitFor(() => expect(waLinks().length).toBeGreaterThan(0));
    fireEvent.click(waLinks()[0]);
    fireEvent.click(waLinks()[0]);

    await waitFor(() => expect(rpc).toHaveBeenCalledTimes(1));
    const args = rpc.mock.calls[0][0];
    expect(args).toMatchObject({
      providerId: "prov-42",
      source: "phone_reveal",
      dogSummary: { category: "training", size: "large", breed: "לברדור", age: "2", energy: "high" },
    });
    expect(JSON.stringify(args.dogSummary)).not.toContain("ישראל");
    expect(JSON.stringify(args.dogSummary)).not.toContain("רקסי");
  });

  it("the WhatsApp greeting carries the Hebrew dog line", async () => {
    __setRecordLeadRpcForTests(vi.fn().mockResolvedValue("lead-1"));
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: /הצג מספר של דני המאלף/ }));
    await waitFor(() => expect(waLinks().length).toBeGreaterThan(0));
    const text = new URL(waLinks()[0].href).searchParams.get("text");
    expect(text).toBe(`היי, הגעתי אליך דרך PawMate\n${DOG_LINE}`);
  });

  it("a failing lead RPC never blocks contact", async () => {
    __setRecordLeadRpcForTests(vi.fn().mockRejectedValue(new Error("boom")));
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: /הצג מספר של דני המאלף/ }));
    await waitFor(() => expect(screen.getByText(/050-1234567/)).toBeInTheDocument());
    expect(waLinks()[0].getAttribute("href")).toContain("wa.me/972501234567");
  });
});

describe("ProviderPage lead recording", () => {
  beforeEach(() => window.localStorage.clear());

  const renderPage = () =>
    // HelmetProvider: ProviderPage renders SEOHead (PAW-SEO-1); App.tsx always provides it.
    render(
      <HelmetProvider>
        <MemoryRouter initialEntries={["/services/dani-dog-trainer"]}>
          <Routes>
            <Route path="/services/:slug" element={<ProviderPage />} />
          </Routes>
        </MemoryRouter>
      </HelmetProvider>,
    );

  it("phone reveal + WhatsApp click = one lead call, with the latest dog profile's summary", async () => {
    const rpc = vi.fn().mockResolvedValue("lead-9");
    __setRecordLeadRpcForTests(rpc);
    renderPage();
    await screen.findByRole("heading", { name: "דני המאלף" });
    fireEvent.click(screen.getByRole("button", { name: "הצג מספר טלפון" }));
    const modal = (await screen.findByText("קבלת פרטי התקשרות")).closest("div.fixed") as HTMLElement;
    const confirmBtn = Array.from(modal.querySelectorAll("button")).find((b) => b.textContent?.trim() === "הצג מספר") as HTMLButtonElement;
    fireEvent.click(confirmBtn);
    await waitFor(() => expect(waLinks().length).toBeGreaterThan(0));
    waLinks().forEach((a) => fireEvent.click(a));

    await waitFor(() => expect(rpc).toHaveBeenCalledTimes(1));
    expect(rpc.mock.calls[0][0]).toMatchObject({ providerId: "prov-42", source: "phone_reveal", dogSummary: { size: "large" } });
    const text = new URL(waLinks()[0].href).searchParams.get("text");
    expect(text).toContain(DOG_LINE);
  });
});
