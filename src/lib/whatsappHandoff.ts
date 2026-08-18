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

/**
 * Normalise a stored phone/whatsapp value into the digits-only form wa.me expects.
 * wa.me requires an international number with no `+`, spaces, or dashes. Providers
 * store values inconsistently ("972501234567", "+972 50-123-4567", "050-1234567"),
 * so strip every non-digit. (Local "05x" numbers are stored in the `whatsapp` column
 * already in 972-prefixed form by the provider onboarding flow; this function does not
 * invent a country code — it only cleans formatting.)
 */
export function normalizeWaNumber(raw: string | undefined | null): string {
  if (!raw) return "";
  return raw.replace(/\D/g, "");
}

/**
 * Build the full message text: the fixed Hebrew greeting, optionally followed by the
 * customer's own note (from the provider-page message box) on a new line.
 */
export function buildHandoffMessage(customerText?: string | null): string {
  const extra = (customerText ?? "").trim();
  return extra ? `${HANDOFF_GREETING}\n${extra}` : HANDOFF_GREETING;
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
): string | null {
  const number = normalizeWaNumber(providerWhatsapp);
  if (!number) return null;
  const text = buildHandoffMessage(customerText);
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}
