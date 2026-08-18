import { describe, it, expect } from "vitest";
import {
  HANDOFF_GREETING,
  buildHandoffMessage,
  buildWhatsappHandoffUrl,
  normalizeWaNumber,
} from "@/lib/whatsappHandoff";

describe("normalizeWaNumber", () => {
  it("strips +, spaces and dashes to digits only", () => {
    expect(normalizeWaNumber("+972 50-123-4567")).toBe("972501234567");
    expect(normalizeWaNumber("972501234567")).toBe("972501234567");
  });

  it("prefixes 972 for bare local Israeli mobile numbers (05x, 10 digits)", () => {
    // The onboarding flow stores raw local numbers (no country code); wa.me needs
    // the international form, so a stored "0501234567" must become "972501234567".
    expect(normalizeWaNumber("0501234567")).toBe("972501234567");
    expect(normalizeWaNumber("050-123-4567")).toBe("972501234567");
    expect(normalizeWaNumber("050 123 4567")).toBe("972501234567");
    // Other 05x prefixes too (052, 054, 058, …).
    expect(normalizeWaNumber("054-9876543")).toBe("972549876543");
  });

  it("does NOT double-prefix numbers already in 972 / +972 form", () => {
    expect(normalizeWaNumber("972501234567")).toBe("972501234567");
    expect(normalizeWaNumber("+972501234567")).toBe("972501234567");
    expect(normalizeWaNumber("+972 50-123-4567")).toBe("972501234567");
    // 00 international access prefix is stripped, not treated as a local trunk 0.
    expect(normalizeWaNumber("00972501234567")).toBe("972501234567");
  });

  it("strips a leftover trunk 0 after the 972 country code", () => {
    // "+972 (0)50-123-4567" and "972-050-1234567" both reduce to digits
    // "9720501234567" (13 digits) — the extra trunk "0" after 972 is invalid and
    // must be dropped so the wa.me link resolves to the real "972501234567".
    expect(normalizeWaNumber("+972 (0)50-123-4567")).toBe("972501234567");
    expect(normalizeWaNumber("972-050-1234567")).toBe("972501234567");
    expect(normalizeWaNumber("9720501234567")).toBe("972501234567");
    expect(normalizeWaNumber("00972 (0)54-987-6543")).toBe("972549876543");
    // The already-correct 12-digit 972 form must NOT be altered (no over-stripping).
    expect(normalizeWaNumber("972501234567")).toBe("972501234567");
    expect(normalizeWaNumber("972041234567")).toBe("972041234567");
  });

  it("prefixes 972 for a mobile missing its trunk 0 (9 digits starting 5)", () => {
    expect(normalizeWaNumber("501234567")).toBe("972501234567");
  });

  it("returns empty string for missing/empty input", () => {
    expect(normalizeWaNumber(undefined)).toBe("");
    expect(normalizeWaNumber(null)).toBe("");
    expect(normalizeWaNumber("")).toBe("");
    expect(normalizeWaNumber("   ")).toBe("");
  });
});

describe("buildHandoffMessage", () => {
  it("is the bare Hebrew greeting when the customer wrote nothing", () => {
    expect(buildHandoffMessage()).toBe(HANDOFF_GREETING);
    expect(buildHandoffMessage("")).toBe(HANDOFF_GREETING);
    expect(buildHandoffMessage("   ")).toBe(HANDOFF_GREETING);
  });

  it("appends the trimmed customer note on a new line", () => {
    expect(buildHandoffMessage("  יש לי כלב לברדור  ")).toBe(
      `${HANDOFF_GREETING}\nיש לי כלב לברדור`,
    );
  });
});

describe("buildWhatsappHandoffUrl", () => {
  it("returns null when the provider has no WhatsApp number", () => {
    expect(buildWhatsappHandoffUrl("")).toBeNull();
    expect(buildWhatsappHandoffUrl(undefined)).toBeNull();
  });

  it("builds a pure client-side wa.me link with the greeting encoded", () => {
    const url = buildWhatsappHandoffUrl("972501234567");
    expect(url).toBe(
      "https://wa.me/972501234567?text=" + encodeURIComponent(HANDOFF_GREETING),
    );
    // Sanity: the exact greeting round-trips out of the encoded URL.
    const text = new URL(url!).searchParams.get("text");
    expect(text).toBe(HANDOFF_GREETING);
  });

  it("includes the customer's note after the greeting", () => {
    const url = buildWhatsappHandoffUrl("+972 50-123-4567", "מתי אפשר לתאם?");
    expect(url).toBe(
      "https://wa.me/972501234567?text=" +
        encodeURIComponent(`${HANDOFF_GREETING}\nמתי אפשר לתאם?`),
    );
    const text = new URL(url!).searchParams.get("text");
    expect(text).toBe(`${HANDOFF_GREETING}\nמתי אפשר לתאם?`);
  });

  it("produces a valid 972 wa.me link from a stored bare local number", () => {
    // Reproduces the false-972-prefix bug: onboarding stores "0501234567" verbatim.
    const url = buildWhatsappHandoffUrl("0501234567");
    expect(url).toBe(
      "https://wa.me/972501234567?text=" + encodeURIComponent(HANDOFF_GREETING),
    );
    // The wa.me path segment must be the international number, never "0501234567".
    expect(new URL(url!).pathname).toBe("/972501234567");
  });

  it("never produces an api.whatsapp.com / Business-API URL (customer-initiated only)", () => {
    const url = buildWhatsappHandoffUrl("972501234567", "hi") ?? "";
    expect(url.startsWith("https://wa.me/")).toBe(true);
    expect(url).not.toContain("api.whatsapp.com");
    expect(url).not.toContain("graph.facebook.com");
  });
});
