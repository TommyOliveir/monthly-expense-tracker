/** A unit's price as the form keeps it: "" when the unit has none. */
export function toPriceInput(price: number | null) {
  return price === null ? "" : String(price);
}
