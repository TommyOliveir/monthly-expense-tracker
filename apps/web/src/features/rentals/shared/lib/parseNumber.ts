type ParsedWholeNumber =
  { ok: true; value: number } | { ok: false; error: string };

type ParsedOptionalWholeNumber =
  { ok: true; value: number | null } | { ok: false; error: string };

/** A required whole number from `min` to `max` (a floor may be negative). */
export function parseWholeNumber(
  input: string,
  min: number,
  max: number,
): ParsedWholeNumber {
  const trimmed = input.trim();
  if (!/^-?\d+$/.test(trimmed)) {
    return { ok: false, error: "Enter a whole number." };
  }
  const value = Number(trimmed);
  if (value < min || value > max) {
    return { ok: false, error: `Enter a number from ${min} to ${max}.` };
  }
  return { ok: true, value };
}

/** Like parseWholeNumber, but an empty field gives null ("not set"). */
export function parseWholeNumberOrNull(
  input: string,
  min: number,
  max: number,
): ParsedOptionalWholeNumber {
  if (!input.trim()) return { ok: true, value: null };
  return parseWholeNumber(input, min, max);
}
