import { defineConfig } from "@playwright/test";

// Allow overriding the target (host:port) so tests can run against an already-running dev server
// on a non-default port. Defaults preserve the original 127.0.0.1:8080 behavior.
const PORT = process.env.PLAYWRIGHT_PORT ?? "8080";
const BASE_URL = process.env.PLAYWRIGHT_BASE_URL ?? `http://127.0.0.1:${PORT}`;

export default defineConfig({
  testDir: "./tests",
  timeout: 60_000,
  use: {
    baseURL: BASE_URL,
    trace: "on-first-retry",
  },
  webServer: {
    command: `npm run dev -- --host 127.0.0.1 --port ${PORT}`,
    url: BASE_URL,
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
