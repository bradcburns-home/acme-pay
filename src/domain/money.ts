import { CurrencyCode } from "./types";

const CURRENCY_SYMBOLS: Record<CurrencyCode, string> = {
  USD: "$",
  EUR: "€",
  GBP: "£",
  JPY: "¥",
};

/**
 * Format integer minor units for UI display, toasts, and audit exports.
 *
 * BUG (Issue #2): Currently assumes all currencies have 2 decimal places (/ 100),
 * causing zero-decimal currencies like JPY (500 minor units = ¥500) to render as ¥5.00.
 */
export function formatMoney(amountMinor: number, currency: CurrencyCode): string {
  const symbol = CURRENCY_SYMBOLS[currency];
  const major = (amountMinor / 100).toFixed(2);
  const [whole, frac] = major.split(".");
  const grouped = Number(whole).toLocaleString("en-US");
  return `${symbol}${grouped}.${frac}`;
}

/**
 * Parse operator-entered major currency input string (e.g. "64" or "64.00" or "500")
 * into integer minor units.
 *
 * BUG (Issue #2): Multiplies by 100 for every currency instead of consulting ISO 4217 exponents.
 */
export function parseMajorToMinor(input: string, _currency: CurrencyCode): number {
  const trimmed = input.trim();
  if (!trimmed || Number.isNaN(Number(trimmed))) {
    throw new Error(`Invalid monetary input: "${input}"`);
  }
  const parsed = Number(trimmed);
  if (parsed <= 0) {
    throw new Error("Refund amount must be greater than zero");
  }
  return Math.round(parsed * 100);
}

export function getCurrencyExponent(currency: CurrencyCode): number {
  // TODO(Issue #2): Wire ISO 4217 minor-unit exponents across formatMoney & parseMajorToMinor
  const EXPONENTS: Record<CurrencyCode, number> = {
    USD: 2,
    EUR: 2,
    GBP: 2,
    JPY: 0,
  };
  return EXPONENTS[currency];
}
