/**
 * WhatsApp lead-handoff (PAW-WA-HANDOFF)
 *
 * Pure, client-side builder for a customer-initiated `wa.me` deep link.
 *
 * The customer taps the button on a provider page; their OWN WhatsApp opens with
 * the provider's number and a prefilled message. The customer presses send, so the
 * provider receives it from the real customer's number and replies directly.
 *
 * This is deliberately NOT the WhatsApp Business API and NOT a PawMate-number send:
 * business-initiated WhatsApp to providers who never opted in is WhatsApp's top ban
 * trigger and is exposed under Israeli anti-spam law (תיקון 40 — up to ₪1,000 per
 * message). Customer-initiated wa.me carries none of that risk, costs nothing, and
 * needs no server. Keep this a pure link builder — never add a server-side send here.
 */

/** The fixed Hebrew greeting that attributes the lead to PawMate. */
export const HANDOFF_GREETING = "היי, הגעתי אליך דרך PawMate";

/** Israel country calling code (no `+`), as wa.me expects. */
const IL_CC = "972";

/**
 * Normalise a stored phone/whatsapp value into the international, digits-only form
 * wa.me expects (no `+`, spaces, or dashes).
 *
 * Providers store values inconsistently ("972501234567", "+972 50-123-4567",
 * "050-1234567", "0501234567") and — critically — the onboarding flow does NOT
 * prefix a country code: `JoinAsProviderPage` writes `form.whatsapp || form.phone`
 * as free text and `addProvider` persists it verbatim. So this function must both
 * clean formatting AND supply the Israeli country code for bare local numbers,
 * otherwise a stored "0501234567" yields a broken `wa.me/0501234567` link.
 *
 * Rules (applied to the digits-only value):
 *  - leading "00"           → international access prefix, dropped first.
 *  - starts with "972"      → already international; but strip a leftover trunk "0"
 *                             (e.g. "9720501234567" from a "+972 (0)50…" source → drop
 *                             the "0" → "972501234567"). A correct 12-digit "972XXXXXXXXX"
 *                             is left as-is.
 *  - "0" + 9 digits (05x…)  → drop the leading trunk "0", prepend "972".
 *  - 9 digits starting "5"   → Israeli mobile missing its trunk "0", prepend "972".
 *  - anything else           → returned cleaned but unchanged (can't safely guess a
 *                              country code; caller still gets a digits-only value).
 */
export function normalizeWaNumber(raw: string | undefined | null): string {
  if (!raw) return "";
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  // "00" international access prefix (e.g. "00972501234567") → drop it.
  const num = digits.startsWith("00") ? digits.slice(2) : digits;
  // Already international (e.g. "972501234567", or "+972…" after stripping "+").
  if (num.startsWith(IL_CC)) {
    // Strip a leftover trunk "0" left over from a "+972 (0)50…" / "972-050-…" source:
    // "972" + "0" + 9 digits (13 total) is invalid — drop the "0" → valid 12-digit form.
    // A correct 12-digit "972XXXXXXXXX" (remainder does NOT start with "0") is untouched.
    const rest = num.slice(IL_CC.length);
    if (rest.length === 10 && rest.startsWith("0")) {
      return IL_CC + rest.slice(1);
    }
    return num;
  }
  // Local trunk form "0XXXXXXXXX" (10 digits): drop the "0", add country code.
  if (num.length === 10 && num.startsWith("0")) {
    return IL_CC + num.slice(1);
  }
  // Israeli mobile without the trunk "0" (9 digits starting "5"): add country code.
  if (num.length === 9 && num.startsWith("5")) {
    return IL_CC + num;
  }
  // Unknown format — return cleaned digits without inventing a country code.
  return num;
}

/**
 * Build the full message text: the fixed Hebrew greeting, then (PAW-LEADS-1) an optional
 * one-line dog summary so the provider sees the context, then the customer's own note
 * (from the provider-page message box). Each on its own line; empty parts are skipped.
 */
export function buildHandoffMessage(customerText?: string | null, dogSummaryLine?: string | null): string {
  return [HANDOFF_GREETING, (dogSummaryLine ?? "").trim(), (customerText ?? "").trim()]
    .filter(Boolean)
    .join("\n");
}

/**
 * Build the customer-initiated wa.me deep link.
 *
 * @returns the https://wa.me/<number>?text=<encoded> URL, or null when the provider
 *          has no usable WhatsApp number (caller should then hide the button).
 */
export function buildWhatsappHandoffUrl(
  providerWhatsapp: string | undefined | null,
  customerText?: string | null,
  dogSummaryLine?: string | null,
): string | null {
  const number = normalizeWaNumber(providerWhatsapp);
  if (!number) return null;
  const text = buildHandoffMessage(customerText, dogSummaryLine);
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}
