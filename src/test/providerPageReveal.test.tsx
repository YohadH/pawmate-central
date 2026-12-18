import type { ReactNode } from "react";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";

/**
 * PAW-WA-HANDOFF — ProviderPage WhatsApp-handoff reveal gating.
 *
 * The desktop sidebar AND the mobile sticky action bar each render a WhatsApp block.
 * BOTH must be gated behind the SAME reveal the phone number uses (phoneRevealed),
 * matching PAW-REVEAL-TRACK:
 *  (a) before any reveal, the real wa.me deep link is ABSENT from the DOM — a visitor
 *      must not be able to read/click the provider's real number from view-source with
 *      zero gating (that was the leak this branch reintroduced);
 *  (b) after clicking reveal + confirming, the real wa.me href appears in both places.
 */

const { logProviderInteraction, trackEvent, provider } = vi.hoisted(() => {
  const provider = {
    id: "prov-99",
    slug: "rina-groomer",
    name: "רינה מספרת כלבים",
    categoryId: "grooming",
    city: "חיפה",
    region: "צפון",
    phone: "052-7654321",
    whatsapp: "972527654321",
    fullDescription: "מספרה מקצועית",
    tags: [],
    isVerified: true,
    isPublished: true,
    featureAccess: {},
  };
  return {
    logProviderInteraction: vi.fn().mockResolvedValue(undefined),
    trackEvent: vi.fn().mockResolvedValue(undefined),
    provider,
  };
});

vi.mock("@/lib/marketplaceData", () => ({
  getProviderBySlug: vi.fn().mockResolvedValue(provider),
  getCategories: vi.fn().mockResolvedValue([{ id: "grooming", slug: "grooming", name: "טיפוח" }]),
  getTags: vi.fn().mockResolvedValue([]),
  getProviders: vi.fn().mockResolvedValue([provider]),
  getProviderStats: vi.fn().mockResolvedValue({ views: 0, phoneClicks: 0, whatsappClicks: 0 }),
  trackEvent: (...args: unknown[]) => trackEvent(...args),
  logProviderInteraction: (...args: unknown[]) => logProviderInteraction(...args),
  // No premium features → analytics block off; keeps the render lean.
  providerHasFeature: () => false,
}));

// Layout pulls Navbar/CartProvider chrome we don't care about here — stub it.
vi.mock("@/components/Layout", () => ({
  default: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

import ProviderPage from "@/pages/ProviderPage";

function renderPage() {
  // HelmetProvider: ProviderPage renders SEOHead (PAW-SEO-1); App.tsx always provides it.
  return render(
    <HelmetProvider>
      <MemoryRouter initialEntries={["/services/rina-groomer"]}>
        <Routes>
          <Route path="/services/:slug" element={<ProviderPage />} />
        </Routes>
      </MemoryRouter>
    </HelmetProvider>,
  );
}

/** Collect every wa.me href currently in the DOM (desktop sidebar + mobile sticky bar). */
function waLinks(): HTMLAnchorElement[] {
  return Array.from(document.querySelectorAll<HTMLAnchorElement>('a[href*="wa.me"]'));
}

describe("ProviderPage — PAW-WA-HANDOFF WhatsApp reveal gating", () => {
  beforeEach(() => {
    logProviderInteraction.mockClear();
    trackEvent.mockClear();
    window.localStorage.clear();
  });

  it("does NOT render the real wa.me link / number in the DOM before reveal", async () => {
    renderPage();
    await screen.findByText("רינה מספרת כלבים");

    // The bug: an unconditional wa.me link carrying the real number in the DOM. Assert none.
    expect(waLinks()).toHaveLength(0);
    // The raw whatsapp digits must not appear anywhere (href or text).
    expect(document.body.innerHTML).not.toContain("wa.me/972527654321");
    expect(document.body.innerHTML).not.toContain("972527654321");
    // Phone number also hidden until reveal.
    expect(screen.queryByText(/052-7654321/)).not.toBeInTheDocument();
  });

  it("renders the real wa.me link (desktop + mobile) after reveal", async () => {
    renderPage();
    await screen.findByText("רינה מספרת כלבים");

    // Kick off the reveal flow via the desktop phone CTA → opens the confirm modal.
    fireEvent.click(screen.getByRole("button", { name: "הצג מספר טלפון" }));

    // Confirm inside the modal. Scope to the modal subtree (its heading is unique) because
    // the mobile sticky-bar phone button also carries the exact label "הצג מספר".
    const modalHeading = await screen.findByText("קבלת פרטי התקשרות");
    const modal = modalHeading.closest("div.fixed") as HTMLElement;
    const confirmBtn = Array.from(modal.querySelectorAll("button")).find(
      (b) => b.textContent?.trim() === "הצג מספר",
    ) as HTMLButtonElement;
    fireEvent.click(confirmBtn);

    // Phone number now visible.
    await waitFor(() => expect(screen.getAllByText(/052-7654321/).length).toBeGreaterThan(0));

    // The real wa.me links are now present — both the desktop sidebar and the mobile bar.
    const links = waLinks();
    expect(links.length).toBeGreaterThanOrEqual(2);
    links.forEach((a) => expect(a.getAttribute("href") ?? "").toContain("wa.me/972527654321"));
  });
});
