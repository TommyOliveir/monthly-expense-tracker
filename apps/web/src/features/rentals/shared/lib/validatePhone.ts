// Same pattern as PHONE_PATTERN in the API (src/common/validators/phone.ts).
const PHONE_PATTERN = /^\+?[0-9()\-\s]{7,20}$/;

/** The error to show for a trimmed phone number, or undefined when valid. */
export function validatePhone(phone: string) {
  if (!phone) return "Enter a phone number.";
  if (!PHONE_PATTERN.test(phone)) return "Enter a number like 0917 123 4567.";
  return undefined;
}
