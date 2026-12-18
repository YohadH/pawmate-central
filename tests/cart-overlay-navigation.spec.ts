import { expect, test } from "@playwright/test";

/**
 * Regression test for PAW-DEF-014.
 *
 * The cart drawer (and its full-page backdrop) is rendered above <Routes>, so it does not
 * unmount on route change. Before the fix, opening the cart and then navigating (in-app link,
 * browser back/forward, or programmatic navigation) left the backdrop mounted on the new page,
 * where it intercepted every click (pointer-events: auto, z-[90], covering the viewport).
 *
 * These tests assert that after a route change the drawer closes, no full-page pointer-events
 * overlay remains, body scroll-lock is released, and an underlying nav link is actually clickable.
 */

// Returns full-page fixed/absolute overlays that would intercept clicks (pointer-events !== none,
// covering >=90% of the viewport from the top-left).
const BLOCKING_OVERLAYS = () => {
  const out: { cls: string; z: string; pe: string }[] = [];
  for (const el of Array.from(document.querySelectorAll("body *"))) {
    const cs = getComputedStyle(el as Element);
    if (cs.position !== "fixed" && cs.position !== "absolute") continue;
    const r = (el as Element).getBoundingClientRect();
    const covers =
      r.width >= window.innerWidth * 0.9 &&
      r.height >= window.innerHeight * 0.9 &&
      r.left <= 1 &&
      r.top <= 1;
    if (!covers) continue;
    if (cs.pointerEvents === "none") continue;
    if (cs.display === "none" || cs.visibility === "hidden" || cs.opacity === "0") continue;
    out.push({ cls: (el as HTMLElement).className?.toString?.() ?? "", z: cs.zIndex, pe: cs.pointerEvents });
  }
  return out;
};

test.beforeEach(async ({ page }) => {
  // Skip the cookie banner so it never contributes to the overlay probe.
  await page.addInitScript(() => {
    try {
      localStorage.setItem("pawmate_gdpr_consent", "accepted");
    } catch {
      /* ignore */
    }
  });
});

test("cart backdrop is removed after SPA navigation while the drawer is open", async ({ page }) => {
  await page.goto("/");

  // Build a real SPA history entry so page.goBack() is a client-side route change (no reload).
  await page.locator('a[href="/about"]').first().click();
  await expect(page).toHaveURL(/\/about$/);

  const cartButton = page.getByRole("button", { name: "פתח סל קניות" });
  await cartButton.first().click();

  // Sanity: while open, the backdrop IS present.
  await expect
    .poll(() => page.evaluate(BLOCKING_OVERLAYS).then((o) => o.length))
    .toBeGreaterThan(0);

  // Navigate back WITHOUT explicitly closing the cart.
  await page.goBack();
  await expect(page).toHaveURL(/\/$|\/$/);

  // The backdrop must be gone and the body scroll-lock released.
  await expect.poll(() => page.evaluate(BLOCKING_OVERLAYS)).toEqual([]);
  await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe("");

  // The underlying page must be clickable: a real click on a nav link navigates.
  await page.locator('a[href="/shop"]:visible').first().click();
  await expect(page).toHaveURL(/\/shop$/);
});

test("closing the cart drawer leaves no blocking overlay (Escape + backdrop click)", async ({ page }) => {
  await page.goto("/");

  const cartButton = page.getByRole("button", { name: "פתח סל קניות" });

  // Close via Escape.
  await cartButton.first().click();
  await expect.poll(() => page.evaluate(BLOCKING_OVERLAYS).then((o) => o.length)).toBeGreaterThan(0);
  await page.keyboard.press("Escape");
  await expect.poll(() => page.evaluate(BLOCKING_OVERLAYS)).toEqual([]);

  // Close via backdrop click.
  await cartButton.first().click();
  await expect.poll(() => page.evaluate(BLOCKING_OVERLAYS).then((o) => o.length)).toBeGreaterThan(0);
  await page.mouse.click(20, 20); // top-left corner = backdrop (drawer sits on the right)
  await expect.poll(() => page.evaluate(BLOCKING_OVERLAYS)).toEqual([]);
});

test("closing the cookie consent banner leaves no blocking overlay", async ({ page }) => {
  // Fresh consent so the banner shows.
  await page.addInitScript(() => {
    try {
      localStorage.removeItem("pawmate_gdpr_consent");
    } catch {
      /* ignore */
    }
  });
  await page.goto("/");

  await expect(page.getByText("פרטיות ועוגיות")).toBeVisible();
  // The banner contributes no full-page backdrop of its own. Poll (don't do a single point-in-time
  // read) so the assertion settles past the initial-load AppLoader/Suspense fallback, which briefly
  // covers the viewport while the lazy route chunk loads — that transient loader is not the banner's,
  // and is gone once the page is interactive (verified: it clears by networkidle).
  await expect.poll(() => page.evaluate(BLOCKING_OVERLAYS)).toEqual([]); // banner itself has no backdrop

  await page.getByRole("button", { name: "דחייה" }).first().click();
  await expect(page.getByText("פרטיות ועוגיות")).toHaveCount(0);
  await expect.poll(() => page.evaluate(BLOCKING_OVERLAYS)).toEqual([]);
});
