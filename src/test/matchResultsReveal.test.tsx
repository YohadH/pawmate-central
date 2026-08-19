import type { ReactNode } from "react";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

/**
 * PAW-WA-HANDOFF — MatchResultsPage contact-reveal gating.
 *
 * On this branch the match card renders a customer-initiated wa.me handoff link plus a
 * tel: link. BOTH must be hidden behind a reveal so the provider's real number never
 * reaches the DOM / view-source before the customer explicitly asks for it:
 *  (a) before reveal: only a "הצג מספר" button — no wa.me href, no raw phone/whatsapp text;
 *  (b) on reveal: the real wa.me link + phone appear. Reveal itself does NOT log — it
 *      exposes BOTH channels at once, so logging a channel on reveal misattributed every
 *      WhatsApp-configured provider to whatsapp_click and double-counted against the wa.me
 *      handler (fix: pawmate-fix-matchresults-reveal-analytics-double-count). Each channel
 *      is instead logged on its OWN click, once, with the channel the customer chose.
 */

const { logProviderInteraction, provider, matchResult } = vi.hoisted(() => {
  const provider = {
    id: "prov-42",
    slug: "dani-dog-trainer",
    name: "דני המאלף",
    categoryId: "training",
    city: "תל אביב",
    region: "מרכז",
    phone: "050-1234567",
    whatsapp: "972501234567",
    shortDescription: "מאלף מוסמך",
    isVerified: true,
    isPublished: true,
  };
  const matchResult = {
    provider_id: "prov-42",
    dog_profile_id: "dog-1",
    score: 88,
    reasons: ["התאמה לגודל", "אותה עיר"],
    warnings: [],
    recommended_next_action: "כדאי ליצור קשר",
  };
  return { logProviderInteraction: vi.fn().mockResolvedValue(undefined), provider, matchResult };
});

vi.mock("@/lib/marketplaceData", () => ({
  getDogProfiles: vi.fn().mockResolvedValue([{ id: "dog-1", dogName: "רקסי", notes: "" }]),
  getProviders: vi.fn().mockResolvedValue([provider]),
  getCategories: vi.fn().mockResolvedValue([{ id: "training", slug: "training", name: "אילוף" }]),
  logProviderInteraction: (...args: unknown[]) => logProviderInteraction(...args),
}));

vi.mock("@/lib/matchEngine", () => ({
  matchProviders: () => [matchResult],
}));

// Layout pulls the Navbar/CartProvider chrome we don't care about here — stub it.
vi.mock("@/components/Layout", () => ({
  default: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

import MatchResultsPage from "@/pages/MatchResultsPage";

function renderPage() {
  return render(
    <MemoryRouter initialEntries={["/match?profileId=dog-1&category=training"]}>
      <MatchResultsPage />
    </MemoryRouter>,
  );
}

/** Every wa.me href currently in the DOM. */
function waLinks(): HTMLAnchorElement[] {
  return Array.from(document.querySelectorAll<HTMLAnchorElement>('a[href*="wa.me"]'));
}

describe("MatchResultsPage — PAW-WA-HANDOFF reveal gating", () => {
  beforeEach(() => {
    logProviderInteraction.mockClear();
    window.localStorage.clear();
  });

  it("hides the wa.me link + phone/whatsapp numbers until reveal is clicked", async () => {
    renderPage();

    // Provider card rendered.
    await screen.findByText("דני המאלף");

    // Reveal button present; the real wa.me link and raw numbers are NOT in the document.
    expect(screen.getByRole("button", { name: /הצג מספר של דני המאלף/ })).toBeInTheDocument();
    expect(waLinks()).toHaveLength(0);
    expect(document.body.innerHTML).not.toContain("wa.me/972501234567");
    expect(document.body.innerHTML).not.toContain("972501234567");
    expect(screen.queryByText(/050-1234567/)).not.toBeInTheDocument();
  });

  it("on reveal: shows the real wa.me link + phone but does NOT log (reveal is not a channel event)", async () => {
    renderPage();
    const revealBtn = await screen.findByRole("button", { name: /הצג מספר של דני המאלף/ });

    fireEvent.click(revealBtn);

    // Phone number now visible.
    await waitFor(() => expect(screen.getByText(/050-1234567/)).toBeInTheDocument());

    // The real wa.me handoff link now present, carrying the real number.
    const links = waLinks();
    expect(links.length).toBeGreaterThanOrEqual(1);
    links.forEach((a) => expect(a.getAttribute("href") ?? "").toContain("wa.me/972501234567"));

    // Reveal exposes both channels — it must NOT log any channel click (that was the
    // double-count/misattribution bug). Nothing is logged until an actual channel click.
    expect(logProviderInteraction).not.toHaveBeenCalled();
  });

  it("logs whatsapp_click ONCE (and no phone_click) when only the WhatsApp link is clicked", async () => {
    renderPage();
    const revealBtn = await screen.findByRole("button", { name: /הצג מספר של דני המאלף/ });
    fireEvent.click(revealBtn);
    await waitFor(() => expect(screen.getByText(/050-1234567/)).toBeInTheDocument());

    const waLink = waLinks()[0];
    fireEvent.click(waLink);

    expect(logProviderInteraction).toHaveBeenCalledTimes(1);
    const [loggedProvider, eventType] = logProviderInteraction.mock.calls[0];
    expect(loggedProvider).toMatchObject({ id: "prov-42", categoryId: "training", city: "תל אביב" });
    expect(eventType).toBe("whatsapp_click");
  });

  it("logs phone_click ONCE (and no whatsapp_click) when only the phone link is clicked", async () => {
    renderPage();
    const revealBtn = await screen.findByRole("button", { name: /הצג מספר של דני המאלף/ });
    fireEvent.click(revealBtn);

    const phoneLink = await screen.findByRole("link", { name: /התקשרו ל דני המאלף|התקשרו לדני המאלף/ });
    fireEvent.click(phoneLink);

    expect(logProviderInteraction).toHaveBeenCalledTimes(1);
    const [loggedProvider, eventType] = logProviderInteraction.mock.calls[0];
    expect(loggedProvider).toMatchObject({ id: "prov-42", categoryId: "training", city: "תל אביב" });
    expect(eventType).toBe("phone_click");
  });
});
