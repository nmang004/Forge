/**
 * Format a phone number to +1-XXX-XXX-XXXX format.
 * Returns null if the input can't be parsed as a valid 10-digit US number.
 */
export function formatPhoneE164(phone: string | null): string | null {
  if (!phone) return null;

  // Strip everything except digits
  const digits = phone.replace(/\D/g, "");

  // Handle 11-digit with leading 1
  const normalized = digits.length === 11 && digits.startsWith("1")
    ? digits.slice(1)
    : digits;

  if (normalized.length !== 10) return null;

  return `+1-${normalized.slice(0, 3)}-${normalized.slice(3, 6)}-${normalized.slice(6)}`;
}
