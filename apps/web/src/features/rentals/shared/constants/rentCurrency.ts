import { getCurrencySymbol } from "@/shared/lib/format";

// Rents are in pesos whatever currency the personal tracker uses.
export const RENT_CURRENCY = "PHP";
export const PESO = getCurrencySymbol(RENT_CURRENCY);
