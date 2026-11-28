// Formatting only: money, percentages, times and the small helpers that put them on the page.
// Kept apart from the scoring so a price is never rounded twice by accident.

const usd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const whole = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

/** $1,299.00 */
export function money(value) {
  return usd.format(Number.isFinite(value) ? value : 0);
}

/** $1,299 — the short form for sums in the header. */
export function moneyShort(value) {
  return '$' + whole.format(Math.round(Number.isFinite(value) ? value : 0));
}

/** 61% — never "61.0%". */
export function percent(value) {
  const n = Number.isFinite(value) ? value : 0;
  const rounded = Math.round(n * 10) / 10;
  return `${Number.isInteger(rounded) ? rounded : rounded.toFixed(1)}%`;
}

/** 1.8× */
export function times(value) {
  return `${(Math.round(value * 10) / 10).toFixed(1)}×`;
}

/** 28 November 2026, 17:59 UTC */
export function checkedAt(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'an unknown time';
  const day = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
  const time = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'UTC',
  }).format(date);
  return `${day}, ${time} UTC`;
}

/** Escape every string that reaches innerHTML: the deals carry quotes, ampersands and dashes. */
export function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** A host name for a source link's label, without the www. */
export function hostOf(url) {
  try {
    return new URL(url).host.replace(/^www\./, '');
  } catch {
    return 'the source';
  }
}
