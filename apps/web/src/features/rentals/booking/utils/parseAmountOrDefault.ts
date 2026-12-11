import { parseAmount } from "@/shared/lib/money";

type ParsedAmount = { ok: true; value: number } | { ok: false; error: string };

/** An amount that may be zero or empty (empty gives `fallback`). */
export function parseAmountOrDefault(
  input: string,
  fallback: number,
): ParsedAmount {
  const trimmed = input.trim().replace(/,/g, "");
  if (!trimmed) return { ok: true, value: fallback };
  // parseAmount rejects zero, which is a fine deposit or cleaning fee.
  if (/^0+(\.0{1,2})?$/.test(trimmed)) return { ok: true, value: 0 };
  return parseAmount(trimmed);
}
