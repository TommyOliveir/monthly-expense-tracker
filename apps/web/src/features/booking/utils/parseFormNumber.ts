import { parseAmount } from "@/shared/lib/money";

type ParsedNumber = { ok: true; value: number } | { ok: false; error: string };

export function parseWholeNumber(
  input: string,
  min: number,
  max: number,
): ParsedNumber {
  const trimmed = input.trim();
  if (!/^\d+$/.test(trimmed))
    return { ok: false, error: "Enter a whole number." };
  const value = Number(trimmed);
  if (value < min || value > max) {
    return { ok: false, error: `Enter a number from ${min} to ${max}.` };
  }
  return { ok: true, value };
}

/** An amount that may be zero or empty (empty gives `fallback`). */
export function parseOptionalAmount(
  input: string,
  fallback: number,
): ParsedNumber {
  const trimmed = input.trim().replace(/,/g, "");
  if (!trimmed) return { ok: true, value: fallback };
  // parseAmount rejects zero, which is a fine deposit or cleaning fee.
  if (/^0+(\.0{1,2})?$/.test(trimmed)) return { ok: true, value: 0 };
  const parsed = parseAmount(trimmed);
  return parsed.ok ? parsed : { ok: false, error: parsed.error };
}
