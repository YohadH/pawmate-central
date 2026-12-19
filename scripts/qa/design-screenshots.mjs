// PAW-DESIGN-1 visual QA: full-page screenshots of the key screens at 390px and 1280px,
// with every Supabase request answered by local fixtures (no remote reads or writes).
//
// How to run (two terminals, from the repo root):
//   1) VITE_SUPABASE_URL=http://supabase.mock.local VITE_SUPABASE_ANON_KEY=mock-anon-key npx vite --port 8100
//   2) node scripts/qa/design-screenshots.mjs <before|after> [--base http://127.0.0.1:8100] [--dry-run]
// Output: qa/design/<label>/<page>-<mobile|desktop>.png plus qa/design/<label>/report.json
// (horizontal-overflow check per screenshot). --dry-run prints the plan without a browser.

import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";

import { categories, dogProfile, providers, tags } from "./design-fixtures.mjs";

const args = process.argv.slice(2);
const label = args.find((a) => !a.startsWith("--")) ?? "after";
const baseIdx = args.indexOf("--base");
const BASE = baseIdx >= 0 ? args[baseIdx + 1] : "http://127.0.0.1:8100";
const DRY = args.includes("--dry-run");
const OUT = path.resolve("qa/design", label);

const viewports = {
  mobile: { width: 390, height: 844 },
  desktop: { width: 1280, height: 860 },
};

const pages = [
  { name: "home", url: "/" },
  { name: "dog-profile-step1", url: "/dog-profile", wizardStep: 1 },
  { name: "dog-profile-step2", url: "/dog-profile", wizardStep: 2 },
  { name: "dog-profile-step3", url: "/dog-profile", wizardStep: 3 },
  { name: "dog-profile-step4", url: "/dog-profile", wizardStep: 4 },
  { name: "match-results", url: `/match-results?profileId=${dogProfile.id}&category=training` },
  { name: "match-results-revealed", url: `/match-results?profileId=${dogProfile.id}&category=training`, reveal: true },
  { name: "services", url: "/services" },
  { name: "find-training-haifa", url: "/find/training/haifa" },
  { name: "provider", url: `/services/${providers[0].slug}` },
  { name: "join-as-provider", url: "/join-as-provider" },
];

if (DRY) {
  console.log(JSON.stringify({ label, BASE, OUT, pages: pages.map((p) => p.name), viewports }, null, 2));
  process.exit(0);
}

mkdirSync(OUT, { recursive: true });

const json = (body, status = 200) => ({
  status,
  contentType: "application/json",
  headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "content-range": "0-0/*" },
  body: JSON.stringify(body),
});

function makeMock() {
  const siteContent = new Map([["mp_dog_profiles", [dogProfile]]]);
  const tables = {
    marketplace_providers: providers,
    marketplace_categories: categories,
    marketplace_tags: tags,
  };

  return async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const method = req.method();
    if (method === "OPTIONS") return route.fulfill(json({}));

    if (url.pathname.startsWith("/auth/")) return route.fulfill(json({ message: "no session" }, 401));
    if (url.pathname.startsWith("/rest/v1/rpc/")) return route.fulfill(json(null));

    const table = url.pathname.replace("/rest/v1/", "");
    const wantsObject = (req.headers()["accept"] ?? "").includes("vnd.pgrst.object");

    if (table === "site_content") {
      if (method === "GET") {
        const keyFilter = url.searchParams.get("key");
        if (keyFilter?.startsWith("eq.")) {
          const key = keyFilter.slice(3);
          const rows = siteContent.has(key) ? [{ key, value: siteContent.get(key) }] : [];
          return route.fulfill(json(wantsObject ? rows[0] ?? null : rows));
        }
        return route.fulfill(json([...siteContent].map(([key, value]) => ({ key, value }))));
      }
      if (method === "POST") {
        try {
          const body = JSON.parse(req.postData() ?? "{}");
          for (const row of Array.isArray(body) ? body : [body]) siteContent.set(row.key, row.value);
        } catch {
          /* ignore */
        }
        return route.fulfill(json([], 201));
      }
      return route.fulfill(json([]));
    }

    if (method === "GET") {
      const rows = tables[table] ?? [];
      return route.fulfill(json(wantsObject ? rows[0] ?? null : rows));
    }
    // Any write (analytics, leads, etc.) is swallowed locally.
    return route.fulfill(json([], 201));
  };
}

async function driveWizard(page, step) {
  if (step >= 1) {
    await page.getByPlaceholder("למשל: סאמר").fill("מילו");
    await page.getByPlaceholder("למשל: תל אביב").fill("חיפה");
  }
  if (step >= 2) {
    await page.getByRole("button", { name: /המשך/ }).click();
    await page.getByRole("button", { name: /אילוף וחינוך/ }).first().click();
  }
  if (step >= 3) {
    await page.getByRole("button", { name: /המשך/ }).click();
    await page.getByRole("button", { name: "חרדת נטישה" }).click();
    await page.getByRole("button", { name: "ריאקטיביות" }).click();
  }
  if (step >= 4) {
    await page.getByRole("button", { name: /המשך/ }).click();
  }
  await page.waitForTimeout(400);
}

const browser = await chromium.launch();
const report = [];
try {
  for (const [vpName, viewport] of Object.entries(viewports)) {
    const context = await browser.newContext({ viewport, locale: "he-IL", reducedMotion: "reduce" });
    await context.addInitScript(() => {
      localStorage.setItem("pawmate_gdpr_consent", "accepted");
    });
    await context.route("http://supabase.mock.local/**", makeMock());
    await context.route(/plausible\.io|supabase\.co/, (route) => route.abort());

    for (const p of pages) {
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", (e) => errors.push(String(e)));
      await page.goto(BASE + p.url, { waitUntil: "networkidle" });
      await page.waitForTimeout(700);
      if (p.wizardStep) await driveWizard(page, p.wizardStep);
      if (p.reveal) {
        const btn = page.getByRole("button", { name: /הצג מספר/ }).first();
        if (await btn.count()) {
          await btn.click();
          await page.waitForTimeout(300);
        }
      }
      // Make ScrollReveal content visible for full-page capture.
      await page.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += 500) {
          window.scrollTo(0, y);
          await new Promise((r) => setTimeout(r, 40));
        }
        window.scrollTo(0, 0);
      });
      await page.waitForTimeout(500);
      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      const file = path.join(OUT, `${p.name}-${vpName}.png`);
      await page.screenshot({ path: file, fullPage: true });
      report.push({
        page: p.name,
        viewport: vpName,
        file: path.relative(process.cwd(), file).replace(/\\/g, "/"),
        horizontalOverflow: overflow.scrollWidth > overflow.clientWidth,
        ...overflow,
        pageErrors: errors,
      });
      console.log(`${vpName} ${p.name}: overflow=${overflow.scrollWidth > overflow.clientWidth} errors=${errors.length}`);
      await page.close();
    }
    await context.close();
  }
} finally {
  await browser.close();
}
writeFileSync(path.join(OUT, "report.json"), JSON.stringify(report, null, 2));
