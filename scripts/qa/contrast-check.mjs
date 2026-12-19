// PAW-DESIGN-1: WCAG contrast check of the main design-token pairs, measured from the
// COMPUTED colors in a real browser (so it checks what index.css actually ships).
// How to run: start the dev server (see design-screenshots.mjs), then
//   node scripts/qa/contrast-check.mjs [--base http://127.0.0.1:8100]
// Exits 1 if any pair is below its threshold. --dry-run lists the pairs only.
import { chromium } from "@playwright/test";

const args = process.argv.slice(2);
const baseIdx = args.indexOf("--base");
const BASE = baseIdx >= 0 ? args[baseIdx + 1] : "http://127.0.0.1:8100";

// [label, foreground var, background var, minimum ratio]
const pairs = [
  ["body text on page", "--foreground", "--background", 4.5],
  ["body text on card", "--card-foreground", "--card", 4.5],
  ["muted text on page", "--muted-foreground", "--background", 4.5],
  ["muted text on card", "--muted-foreground", "--card", 4.5],
  ["muted text on muted", "--muted-foreground", "--muted", 4.5],
  ["muted text on sand", "--muted-foreground", "--secondary", 4.5],
  ["primary button text", "--primary-foreground", "--primary", 4.5],
  ["primary button hover", "--primary-foreground", "--brown-deep", 4.5],
  ["brown link on page", "--primary", "--background", 4.5],
  ["fit chip text (light green)", "--accent-foreground", "--accent", 4.5],
  ["green text on card", "--leaf-text", "--card", 4.5],
  ["green text on leaf-soft", "--leaf-text", "--leaf-soft", 4.5],
  ["contact button (white on leaf-deep)", "#ffffff", "--leaf-deep", 4.5],
  ["warning text", "--warning-foreground", "--warning", 4.5],
  ["destructive button", "--destructive-foreground", "--destructive", 4.5],
  ["focus ring vs page (non-text 3:1)", "--ring", "--background", 3],
  ["input border vs card (non-text 3:1)", "--input", "--card", 3],
  ["footer text (cream on ink)", "--background", "--foreground", 4.5],
];

if (args.includes("--dry-run")) {
  console.table(pairs.map(([label, fg, bg, min]) => ({ label, fg, bg, min })));
  process.exit(0);
}

const browser = await chromium.launch();
const page = await browser.newPage();
await page.route(/supabase\.mock\.local|plausible\.io|supabase\.co/, (r) =>
  r.request().url().includes("supabase.mock.local")
    ? r.fulfill({ status: 200, contentType: "application/json", body: "[]" })
    : r.abort(),
);
await page.goto(BASE + "/", { waitUntil: "networkidle" });

const results = await page.evaluate((pairs) => {
  const probe = document.createElement("div");
  document.body.appendChild(probe);
  const rgb = (value) => {
    probe.style.color = value.startsWith("#") ? value : `hsl(var(${value}))`;
    return getComputedStyle(probe).color.match(/[\d.]+/g).slice(0, 3).map(Number);
  };
  const lum = ([r, g, b]) => {
    const f = (c) => {
      c /= 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  return pairs.map(([label, fg, bg, min]) => {
    const a = lum(rgb(fg));
    const b = lum(rgb(bg));
    const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    return { label, ratio: Number(ratio.toFixed(2)), min, pass: ratio >= min };
  });
}, pairs);

await browser.close();
console.table(results);
const failed = results.filter((r) => !r.pass);
if (failed.length) {
  console.error(`${failed.length} pair(s) below threshold`);
  process.exit(1);
}
console.log(`All ${results.length} token pairs pass.`);
