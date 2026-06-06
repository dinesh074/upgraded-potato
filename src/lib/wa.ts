// =====================================================================
// WhatsApp click-to-chat helpers (wa.me). No paid provider required for MVP.
// =====================================================================

/** Normalize an Indian phone number to E.164-ish digits (no +). 10-digit -> 91 prefix. */
export function normalizePhone(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, "");
  if (!digits) return null;
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

/** Build a wa.me click-to-chat URL, or null if there's no usable number. */
export function waMeUrl(phone: string | null | undefined, message: string): string | null {
  const intl = normalizePhone(phone);
  if (!intl) return null;
  return `https://wa.me/${intl}?text=${encodeURIComponent(message)}`;
}

/** Boarding OTP message sent to a rider. */
export function otpMessage(orgName: string, code: string, ttlSeconds: number): string {
  const mins = Math.max(1, Math.round(ttlSeconds / 60));
  return `${orgName} cab: your boarding OTP is ${code}. Share it with your driver to start the trip. Valid for ${mins} min.`;
}

/** SOS alert message sent to security/admin contacts. */
export function sosMessage(orgName: string, riderName: string, mapUrl: string | null): string {
  const loc = mapUrl ? ` Live location: ${mapUrl}` : "";
  return `🚨 ${orgName} SOS: ${riderName} triggered an emergency during a cab trip. Please respond immediately.${loc}`;
}

/** A Google Maps link for a coordinate, or null. */
export function mapsUrl(lat: number | null | undefined, lng: number | null | undefined): string | null {
  if (lat == null || lng == null) return null;
  return `https://maps.google.com/?q=${lat},${lng}`;
}

