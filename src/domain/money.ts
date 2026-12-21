import { CurrencyCode } from "./types";

const CURRENCY_SYMBOLS: Record<CurrencyCode, string> = {
  USD: "$",
  EUR: "€",
  GBP: "£",
  JPY: "¥",
};

const ISO_4217_EXPONENTS: Record<CurrencyCode, number> = {
  USD: 2,
  EUR: 2,
  GBP: 2,
  JPY: 0,
};

export function getCurrencyExponent(currency: CurrencyCode): number {
  return ISO_4217_EXPONENTS[currency];
}

/**
 * Format integer minor units for UI display, toasts, and audit exports
 * using ISO 4217 minor-unit exponents (e.g. JPY=0 -> ¥500; USD=2 -> $64.00).
 */
export function formatMoney(amountMinor: number, currency: CurrencyCode): string {
  const symbol = CURRENCY_SYMBOLS[currency];
  const exp = getCurrencyExponent(currency);
  const divisor = 10 ** exp;
  if (exp === 0) {
    return `${symbol}${Math.round(amountMinor).toLocaleString("en-US")}`;
  }
  const fixed = (amountMinor / divisor).toFixed(exp);
  const [whole, frac] = fixed.split(".");
  const grouped = Number(whole).toLocaleString("en-US");
  return `${symbol}${grouped}.${frac}`;
}

/**
 * Parse operator-entered major currency input string into integer minor units
 * using ISO 4217 minor-unit exponents.
 */
export function parseMajorToMinor(input: string, currency: CurrencyCode): number {
  const trimmed = input.trim();
  if (!trimmed || Number.isNaN(Number(trimmed))) {
    throw new Error(`Invalid monetary input: "${input}"`);
  }
  const exp = getCurrencyExponent(currency);
  if (exp === 0 && trimmed.includes(".")) {
    throw new Error(`${currency} is a zero-decimal currency`);
  }
  const parsed = Number(trimmed);
  if (parsed <= 0) {
    throw new Error("Refund amount must be greater than zero");
  }
  return Math.round(parsed * 10 ** exp);
}
