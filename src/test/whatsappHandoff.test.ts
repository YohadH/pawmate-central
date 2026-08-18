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

  it("never produces an api.whatsapp.com / Business-API URL (customer-initiated only)", () => {
    const url = buildWhatsappHandoffUrl("972501234567", "hi") ?? "";
    expect(url.startsWith("https://wa.me/")).toBe(true);
    expect(url).not.toContain("api.whatsapp.com");
    expect(url).not.toContain("graph.facebook.com");
  });
});
