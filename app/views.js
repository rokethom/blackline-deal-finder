// The HTML, one function per screen: the board, one deal, and the page for an address that names
// no deal. Everything that reaches innerHTML goes through esc(); every outbound link is
// target="_blank" rel="noopener noreferrer".

import { CHECKED_AT } from './data.js';
import { esc, money, moneyShort, percent, times, checkedAt, hostOf } from './format.js';
import { VERDICTS, FULL_EDGE, FULL_DEPTH } from './score.js';

export const SORTS = [
  { id: 'score', label: 'Deal score' },
  { id: 'discount', label: 'Biggest discount' },
  { id: 'save', label: 'Most dollars saved' },
  { id: 'price', label: 'Lowest price first' },
  { id: 'name', label: 'Name, A–Z' },
];

/** A verdict chip: the label, and optionally the ratio behind it, so it is never a bare word. */
function verdictChip(deal, { withRatio = false } = {}) {
  return `<span class="chip chip-${deal.verdict}">
      <span class="chip-dot" aria-hidden="true"></span>${esc(VERDICTS[deal.verdict].label)}${
        withRatio ? `<span class="chip-ratio">${esc(times(deal.edge))} its norm</span>` : ''
      }</span>`;
}

/** The score as a number and a bar. */
function scoreBadge(deal, { large = false } = {}) {
  return `<div class="score${large ? ' score-large' : ''}" title="Deal score ${deal.score} of 100">
      <span class="score-num">${deal.score}</span><span class="score-max">/100</span>
      <span class="score-bar" aria-hidden="true"><span style="width:${deal.score}%"></span></span>
    </div>`;
}

function pricePair(deal, { large = false } = {}) {
  return `<div class="prices${large ? ' prices-large' : ''}">
      <span class="price-now">${esc(money(deal.sale))}</span>
      <span class="price-was"><span class="price-was-label">was</span> ${esc(money(deal.usual))}</span>
      <span class="price-save">saves ${esc(money(deal.save))} · ${esc(percent(deal.discount))} off</span>
    </div>`;
}

function outbound(url, label, extra = '') {
  return `<a class="out" href="${esc(url)}" target="_blank" rel="noopener noreferrer"${extra}>${esc(
    label,
  )}<span aria-hidden="true"> ↗</span><span class="sr"> (opens the store page in a new tab)</span></a>`;
}

function row(deal) {
  return `<li class="deal-row" data-id="${esc(deal.id)}">
      ${scoreBadge(deal)}
      <div class="deal-main">
        <h3 class="deal-name"><a href="#/deal/${encodeURIComponent(deal.id)}">${esc(deal.product)}</a></h3>
        <p class="deal-where">
          <span class="deal-store">${esc(deal.store)}</span>
          <span class="dot" aria-hidden="true">·</span>
          <span class="deal-cat">${esc(deal.category)}</span>
          ${verdictChip(deal, { withRatio: true })}
        </p>
      </div>
      ${pricePair(deal)}
      <div class="deal-act">${outbound(deal.url, `See it at ${deal.store}`)}</div>
    </li>`;
}

function categoryChips(deals, selected) {
  const counts = new Map();
  for (const deal of deals) counts.set(deal.category, (counts.get(deal.category) ?? 0) + 1);
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(
      ([category, count]) => `<button type="button" class="filter-chip${
        selected.has(category) ? ' is-on' : ''
      }" data-category="${esc(category)}" aria-pressed="${selected.has(category)}"
        >${esc(category)}<span class="chip-count">${count}</span></button>`,
    )
    .join('');
}

function storeOptions(deals, current) {
  const counts = new Map();
  for (const deal of deals) counts.set(deal.store, (counts.get(deal.store) ?? 0) + 1);
  const options = [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(
      ([store, count]) =>
        `<option value="${esc(store)}"${store === current ? ' selected' : ''}>${esc(store)} (${count})</option>`,
    )
    .join('');
  return `<option value=""${current === '' ? ' selected' : ''}>Every store</option>` + options;
}

/**
 * The board: every deal with its prices, its verdict and its score, the filters that cut the list,
 * and the counts that say what is on screen. `view` holds the whole ranked board (`rank`), the rows
 * the filters leave (`shown`), the filter state, the summary counts and the sort list.
 */
export function board(view) {
  const { rank, shown, filters, summary } = view;
  const anyFilter =
    filters.query !== '' ||
    filters.categories.size > 0 ||
    filters.store !== '' ||
    filters.minDiscount > 0;

  const empty = `<li class="empty">
      <h3>No deal here clears those filters</h3>
      <p>${
        filters.categories.size > 0
          ? `${esc([...filters.categories].join(', '))} has nothing at ${esc(percent(filters.minDiscount))} off or more.`
          : `Nothing on the board is ${esc(percent(filters.minDiscount))} off or more.`
      } Clear a filter and the other deals come back.</p>
    </li>`;

  return `<section class="board">
      <div class="board-head">
        <h1>The board</h1>
        <p class="board-sub">
          <strong>${summary.count}</strong> deals from six stores, each priced from a named source and read at
          ${esc(checkedAt(CHECKED_AT))}. <strong>${summary.lows}</strong> are true lows once measured against
          the usual cut for their own category.
        </p>
      </div>

      <form class="controls" role="search" onsubmit="return false">
        <label class="field field-search">
          <span class="field-label">Search</span>
          <input id="q" type="search" placeholder="product, store or category" value="${esc(
            filters.query,
          )}" autocomplete="off" spellcheck="false" />
        </label>
        <label class="field">
          <span class="field-label">Sort by</span>
          <select id="sort">
            ${SORTS.map(
              (sort) =>
                `<option value="${sort.id}"${sort.id === filters.sort ? ' selected' : ''}>${esc(
                  sort.label,
                )}</option>`,
            ).join('')}
          </select>
        </label>
        <label class="field">
          <span class="field-label">Store</span>
          <select id="store">${storeOptions(rank, filters.store)}</select>
        </label>
        <label class="field field-range">
          <span class="field-label">At least <output id="min-out">${esc(percent(filters.minDiscount))}</output> off</span>
          <input id="min" type="range" min="0" max="60" step="5" value="${filters.minDiscount}" />
        </label>
        <button type="button" class="clear" id="clear"${anyFilter ? '' : ' hidden'}>Clear filters</button>
      </form>

      <div class="catbar" role="group" aria-label="Categories">${categoryChips(rank, filters.categories)}</div>

      <p class="count" role="status">Showing <strong>${shown.length}</strong> of ${rank.length} deals${
        anyFilter ? '' : ' — every one of them'
      }</p>

      <ul class="rows">
        <li class="rows-head" aria-hidden="true"><span>Score</span><span>Deal</span><span>Price</span><span></span></li>
        ${shown.length > 0 ? shown.map(row).join('') : empty}
      </ul>
    </section>`;
}

/** One deal, with the arithmetic behind its verdict and its score on the page. */
export function dealPage(deal, related) {
  const verdict = VERDICTS[deal.verdict];
  const sample =
    deal.normSample === 75 ? 'all 75 deals on this board' : `${deal.normSample} ${deal.category} deals`;
  return `<article class="detail">
      <a class="back" href="#/">← All deals</a>

      <div class="detail-head">
        <div>
          <p class="detail-where">${esc(deal.store)} <span class="dot" aria-hidden="true">·</span> ${esc(
            deal.category,
          )}</p>
          <h1 class="detail-name">${esc(deal.product)}</h1>
          ${deal.note ? `<p class="detail-note">${esc(deal.note)}</p>` : ''}
        </div>
        ${scoreBadge(deal, { large: true })}
      </div>

      <div class="detail-grid">
        <section class="panel panel-price">
          <h2>Price</h2>
          ${pricePair(deal, { large: true })}
          ${outbound(deal.url, `See it at ${deal.store}`, ' class="cta"')}
          <p class="fine">Read at ${esc(deal.sourceName)} on ${esc(
            checkedAt(CHECKED_AT),
          )}. Prices move without notice, so check the store page before you buy.</p>
        </section>

        <section class="panel panel-verdict">
          <h2>Is it really a deal?</h2>
          <p class="verdict-line">${verdictChip(deal)}</p>
          <p class="verdict-say">${esc(verdict.blurb)}</p>
          <p class="verdict-math">
            This one cuts <strong>${esc(percent(deal.discount))}</strong>. The typical Black Friday cut on this
            site for ${esc(deal.category.toLowerCase())} is <strong>${esc(percent(deal.norm))}</strong>, measured
            across ${esc(sample)} — so this cut is <strong>${esc(times(deal.edge))}</strong> the norm.
          </p>
          <div class="meter" role="img" aria-label="This cut, ${esc(times(deal.edge))} the category norm of ${esc(percent(deal.norm))}">
            <div class="meter-track">
              <div class="meter-fill" style="width:${Math.min(100, Math.round((deal.edge / 2) * 100))}%"></div>
              <div class="meter-norm" style="left:50%"><span>norm ${esc(percent(deal.norm))}</span></div>
            </div>
            <p class="meter-scale"><span>0% off</span><span>twice the norm</span></p>
          </div>
        </section>

        <section class="panel panel-score">
          <h2>Deal score ${deal.score}<span class="of">/100</span></h2>
          <div class="score-split">
            <div class="split">
              <span class="split-label">Depth of the cut</span>
              <span class="split-value">${esc(percent(deal.discount))} against a ${FULL_DEPTH}% ceiling</span>
              <span class="split-bar" aria-hidden="true"><span style="width:${Math.round(
                deal.parts.depth * 100,
              )}%"></span></span>
            </div>
            <div class="split">
              <span class="split-label">Against its category's norm</span>
              <span class="split-value">${esc(times(deal.edge))} — ${FULL_EDGE}× earns full marks</span>
              <span class="split-bar" aria-hidden="true"><span style="width:${Math.round(
                deal.parts.pastNorm * 100,
              )}%"></span></span>
            </div>
          </div>
          <p class="fine">Half the score is how deep the cut is, half is how far past the norm for its category
          it runs. Both halves are shown above, so the number can be checked.</p>
        </section>

        <section class="panel panel-source">
          <h2>Where this price came from</h2>
          <dl class="facts">
            <dt>Store</dt><dd>${esc(deal.store)}</dd>
            <dt>Checked</dt><dd>${esc(checkedAt(CHECKED_AT))}</dd>
            <dt>Source</dt><dd><a class="src" href="${esc(deal.source)}" target="_blank" rel="noopener noreferrer"
              >${esc(deal.sourceName)} on ${esc(hostOf(deal.source))} ↗</a></dd>
            <dt>Category</dt><dd>${esc(deal.category)}, norm ${esc(percent(deal.norm))}</dd>
          </dl>
        </section>
      </div>

      ${
        related.length > 0
          ? `<section class="related">
        <h2>More ${esc(deal.category.toLowerCase())} on the board</h2>
        <ul class="rows">${related.map(row).join('')}</ul>
      </section>`
          : ''
      }
    </article>`;
}

/** An address that names no deal on this board. */
export function notFound(id) {
  return `<section class="missing">
      <h1>No deal at that address</h1>
      <p>Nothing on the board has the id <code>${esc(id)}</code>, so there is no price or verdict to show
      for it.</p>
      <a class="cta" href="#/">Back to the board →</a>
    </section>`;
}

/** The line under the masthead: the board's shape, then the deal on screen when there is one. */
export function mastheadMeta(summary) {
  return `${summary.count} deals · ${summary.lows} true lows · ${esc(
    moneyShort(summary.totalSave),
  )} of cuts if you bought every one · prices read ${esc(checkedAt(CHECKED_AT))}`;
}
