/**
 * Formatting helpers for currency, numbers and dates.
 */

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Format a monetary value (number or numeric string) as USD with 2 decimals.
 * Falls back to "$0.00" for null/undefined/NaN inputs.
 */
export function formatCurrency(value) {
  const n = Number(value);
  if (value == null || Number.isNaN(n)) return currencyFormatter.format(0);
  return currencyFormatter.format(n);
}

/**
 * Round a number to 2 decimals and return it as a Number (for previews).
 */
export function round2(value) {
  const n = Number(value);
  if (Number.isNaN(n)) return 0;
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

const dateTimeFormatter = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

const dateFormatter = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
});

/**
 * Parse an ISO datetime string from the backend. The backend stores UTC
 * timestamps; if the string lacks a timezone suffix we treat it as UTC.
 */
function parseDate(value) {
  if (!value) return null;
  let s = String(value);
  const hasTz = /[zZ]|[+-]\d{2}:?\d{2}$/.test(s);
  if (!hasTz && s.includes('T')) s = `${s}Z`;
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Format an ISO datetime as a readable date + time. */
export function formatDateTime(value) {
  const d = parseDate(value);
  return d ? dateTimeFormatter.format(d) : '—';
}

/** Format an ISO datetime as a readable date (no time). */
export function formatDate(value) {
  const d = parseDate(value);
  return d ? dateFormatter.format(d) : '—';
}
