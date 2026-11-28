// The "is this really a deal" arithmetic, in one place, with no magic numbers hidden in the views.
//
// A discount alone says very little. What a category normally cuts on Black Friday is the
// yardstick: 30% off a TV is ordinary when TVs run 38% off, while 30% off a laptop is a find when
// laptops average 27%. So every verdict here is a ratio against the median discount of the deals
// in that same category on this board, and every score is a blend of how deep the cut is and how
// far past its own category norm it runs. Both are computed at load from data.js, so the board,
// the detail page and the counts in the filters can never drift apart.

import { DEALS } from './data.js';

/** The fewest deals a category needs before its own median is used as its norm. */
const MIN_SAMPLE = 4;

/** Median of a list of numbers (0 for an empty list). */
export function median(values) {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** The typical cut of every deal on the board, and of each category with enough deals to have one. */
export const OVERALL_NORM = round1(median(DEALS.map((d) => d.discount)));

export const CATEGORY_NORM = (() => {
  const byCategory = new Map();
  for (const deal of DEALS) {
    if (!byCategory.has(deal.category)) byCategory.set(deal.category, []);
    byCategory.get(deal.category).push(deal.discount);
  }
  const norm = {};
  for (const [category, discounts] of byCategory) {
    // Two deals do not make a norm; below four the board-wide norm stands in and the page says so.
    norm[category] = discounts.length >= MIN_SAMPLE ? round1(median(discounts)) : OVERALL_NORM;
  }
  return norm;
})();

/** How many deals each category's norm was measured on, 0 where it borrowed the board's norm. */
const CATEGORY_SAMPLE = (() => {
  const counts = {};
  for (const deal of DEALS) counts[deal.category] = (counts[deal.category] ?? 0) + 1;
  for (const category of Object.keys(counts)) {
    if (counts[category] < MIN_SAMPLE) counts[category] = 0;
  }
  return counts;
})();

/** How many deals a category's norm was measured on; the whole board where its own count is thin. */
export function normSample(category) {
  const own = CATEGORY_SAMPLE[category] ?? 0;
  return own >= MIN_SAMPLE ? own : DEALS.length;
}

/** The typical cut a deal is judged against. */
export function normFor(category) {
  return CATEGORY_NORM[category] ?? OVERALL_NORM;
}

/** The cut as a multiple of its category's norm: 1.0 is exactly typical, 1.8 is nearly twice it. */
export function edgeOf(deal) {
  const norm = normFor(deal.category);
  return norm > 0 ? deal.discount / norm : 1;
}

/**
 * The verdict: a true low is well past what the category normally cuts, strong is past it,
 * routine is about the norm, thin is under it. Thresholds are on the ratio, not on the percent,
 * which is why a 20% cut can be a true low in one category and thin in another.
 */
export function verdictOf(deal) {
  const edge = edgeOf(deal);
  if (edge >= 1.4) return 'true-low';
  if (edge >= 1.12) return 'strong';
  if (edge >= 0.85) return 'routine';
  return 'weak';
}

export const VERDICTS = {
  'true-low': {
    label: 'True low',
    blurb: 'Well past what this category normally cuts on Black Friday.',
  },
  strong: { label: 'Strong', blurb: 'Past what this category normally cuts.' },
  routine: { label: 'Routine', blurb: 'About what this category normally cuts.' },
  weak: { label: 'Thin', blurb: 'Under what this category normally cuts.' },
};

/**
 * The deal score, 0–100: half of it is how deep the cut is (a 60% cut is full depth), half is how
 * far past its category's norm it runs (twice the norm is full marks). Both halves are public in
 * `scoreParts`, so a detail page can show the sum instead of asserting a number.
 */
export const FULL_DEPTH = 60;
export const FULL_EDGE = 2;

export function scoreParts(deal) {
  const depth = clamp01(deal.discount / FULL_DEPTH);
  const edge = edgeOf(deal);
  const pastNorm = clamp01((edge - 0.5) / (FULL_EDGE - 0.5));
  return { depth, pastNorm, score: Math.round(100 * (0.5 * depth + 0.5 * pastNorm)) };
}

export function scoreOf(deal) {
  return scoreParts(deal).score;
}

/** The deals with everything the views need, worked out once. */
export const RANKED = DEALS.map((deal) => {
  const score = scoreParts(deal);
  return {
    ...deal,
    norm: normFor(deal.category),
    normSample: normSample(deal.category),
    edge: edgeOf(deal),
    verdict: verdictOf(deal),
    score: score.score,
    parts: score,
  };
}).sort((a, b) => b.score - a.score || a.product.localeCompare(b.product));

/** Board-wide counts, for the header and the filter labels. */
export function summarise(deals) {
  const lows = deals.filter((d) => d.verdict === 'true-low').length;
  const totalSave = deals.reduce((sum, d) => sum + Math.max(0, d.save), 0);
  return { count: deals.length, lows, totalSave };
}

function clamp01(n) {
  return Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0;
}

function round1(n) {
  return Math.round(n * 10) / 10;
}
