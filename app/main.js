// The entry module: filter state, sorting, hash routing and the wiring between them.
//
//   #/            the board — search, category chips, store and minimum-discount filters, five sorts
//   #/deal/<id>   one deal: both prices, the verdict with the norm it was judged against, the score
//
// The filter state lives here and survives navigation, so coming back from a deal finds the list
// as it was left. window.__shotReady is false while a screen renders and true once it is on the
// page, so a screenshot script knows when the screen has settled.

import { RANKED, summarise } from './score.js';
import { board, dealPage, notFound, mastheadMeta } from './views.js';

const app = document.getElementById('app');
const meta = document.getElementById('masthead-meta');

const SUMMARY = summarise(RANKED);
const BARE = { query: '', categories: new Set(), store: '', minDiscount: 0, sort: 'score' };
let filters = { ...BARE };

const comparators = {
  score: (a, b) => b.score - a.score || a.product.localeCompare(b.product),
  discount: (a, b) => b.discount - a.discount || b.score - a.score,
  save: (a, b) => b.save - a.save || b.score - a.score,
  price: (a, b) => a.sale - b.sale || b.score - a.score,
  name: (a, b) => a.product.localeCompare(b.product),
};

function matches(deal) {
  if (filters.categories.size > 0 && !filters.categories.has(deal.category)) return false;
  if (filters.store !== '' && deal.store !== filters.store) return false;
  if (deal.discount < filters.minDiscount) return false;
  if (filters.query !== '') {
    const haystack = `${deal.product} ${deal.store} ${deal.category}`.toLowerCase();
    for (const word of filters.query.toLowerCase().split(/\s+/).filter(Boolean)) {
      if (!haystack.includes(word)) return false;
    }
  }
  return true;
}

function route() {
  const hash = location.hash || '#/';
  const match = hash.match(/^#\/deal\/([^/?#]+)/);
  return match ? { name: 'deal', id: decodeURIComponent(match[1]) } : { name: 'board' };
}

function render() {
  window.__shotReady = false;
  meta.textContent = mastheadMeta(SUMMARY);
  const here = route();

  if (here.name === 'deal') {
    const found = RANKED.find((deal) => deal.id === here.id);
    if (found === undefined) {
      document.title = 'No deal at that address — Blackline';
      app.innerHTML = notFound(here.id);
    } else {
      document.title = `${found.product} at ${found.store} — Blackline`;
      const related = RANKED.filter((deal) => deal.category === found.category && deal.id !== found.id).slice(0, 4);
      app.innerHTML = dealPage(found, related);
    }
  } else {
    document.title = 'Blackline — Black Friday deals, checked against their own category';
    const shown = RANKED.filter(matches).sort(comparators[filters.sort] ?? comparators.score);
    app.innerHTML = board({ rank: RANKED, shown, filters, summary: SUMMARY });
    wireBoard();
  }

  window.scrollTo(0, 0);
  requestAnimationFrame(() => {
    window.__shotReady = true;
  });
}

/** The board's controls are rebuilt with the board, so they are wired again after each render. */
function wireBoard() {
  const search = app.querySelector('#q');
  if (search !== null) {
    search.addEventListener('input', () => {
      const caret = search.selectionStart;
      filters = { ...filters, query: search.value };
      render();
      const again = app.querySelector('#q');
      if (again !== null) {
        again.focus();
        again.setSelectionRange(caret, caret);
      }
    });
  }

  const sort = app.querySelector('#sort');
  if (sort !== null) {
    sort.addEventListener('change', () => {
      filters = { ...filters, sort: sort.value };
      render();
    });
  }

  const store = app.querySelector('#store');
  if (store !== null) {
    store.addEventListener('change', () => {
      filters = { ...filters, store: store.value };
      render();
    });
  }

  const min = app.querySelector('#min');
  if (min !== null) {
    min.addEventListener('input', () => {
      const output = app.querySelector('#min-out');
      if (output !== null) output.textContent = `${min.value}%`;
    });
    min.addEventListener('change', () => {
      filters = { ...filters, minDiscount: Number(min.value) };
      render();
    });
  }

  for (const chip of app.querySelectorAll('.filter-chip')) {
    chip.addEventListener('click', () => {
      const next = new Set(filters.categories);
      if (next.has(chip.dataset.category)) next.delete(chip.dataset.category);
      else next.add(chip.dataset.category);
      filters = { ...filters, categories: next };
      render();
    });
  }

  const clear = app.querySelector('#clear');
  if (clear !== null) {
    clear.addEventListener('click', () => {
      filters = { ...BARE };
      render();
    });
  }
}

window.addEventListener('hashchange', render);
render();
