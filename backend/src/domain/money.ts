/**
 * Prices are stored as whole cents so that totals like 3 x 19.99 never pick up
 * floating point noise. The API still speaks in normal decimal amounts.
 */
export function toCents(amount: number): number {
  return Math.round(amount * 100);
}

export function fromCents(cents: number): number {
  return cents / 100;
}

/** True when `amount` has at most two decimal places. */
export function hasValidPrecision(amount: number): boolean {
  return Math.abs(amount * 100 - Math.round(amount * 100)) < 1e-6;
}
