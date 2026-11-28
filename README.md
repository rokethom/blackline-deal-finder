# Blackline — a Black Friday deal finder that says whether a deal is really a deal

[![make.fun · black-friday-deal-finder-01](https://make.fun/badge/black-friday-deal-finder-01.svg)](https://make.fun/bounty/black-friday-deal-finder-01?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![rank](https://make.fun/badge/black-friday-deal-finder-01/rokethom/blackline-deal-finder/rank.svg)](https://make.fun/bounty/black-friday-deal-finder-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![reward](https://make.fun/badge/black-friday-deal-finder-01/rokethom/blackline-deal-finder/reward.svg)](https://make.fun/bounty/black-friday-deal-finder-01?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)

75 Black Friday and Cyber Monday deals from six stores (Amazon, Best Buy, Walmart, Dell, HP and
Lenovo), each with the sale price, the usual price and the page the price was read from — and each
judged against the typical discount in its own category, because a 30% cut is ordinary for a TV and
a find for a laptop.

The site is a folder of static files: no framework, no build step, no network request at run time.
It opens on a desktop and on a phone, and every deal links out to the store's own page.

## Run it

```sh
node serve.ts        # serves app/ on http://localhost:8080
```

Or open `app/index.html` directly. To produce the entry's dossier (the screenshots, the first
load's files and bytes, and the source) the way the scorer reads it:

```sh
MAKEFUN_OUTPUT_DIR=out node --experimental-strip-types main.ts
```

## How the "is it really a deal" signal works

`app/score.js` holds the whole rule, and nothing in it is a guess:

- **The norm.** For every category, the median discount of the deals on this board in that category
  (the board-wide median stands in for a category with fewer than four deals).
- **The verdict.** The deal's discount divided by its category's norm: `≥ 1.4×` is a **true low**,
  `≥ 1.12×` **strong**, `≥ 0.85×` **routine**, below that **thin**. The ratio, not the percent, is
  what decides — which is why a 20% cut can be a true low in one category and thin in another.
- **The score (0–100).** Half is the depth of the cut against a 60% ceiling, half is how far past
  the norm it runs (2× the norm earns full marks). Both halves are shown on the deal page.

## What is in the folder

```
app/index.html     the page a browser opens
app/main.js        filter state, five sorts, hash routing (#/ and #/deal/<id>)
app/views.js       the HTML for the board, one deal and an unknown address
app/score.js       the category norms, the verdict rule and the deal score
app/data.js        the 75 deals as they were read, with the source of each price
app/format.js      money, percentages and the escaping every string goes through
app/style.css      the dark theme, desktop and phone
screenshots/       four renders of the site, the first the cover
shots.json         the view and viewport behind each screenshot
main.ts            copies app/ and screenshots/ to the output directory and writes dossier.json
serve.ts           a static server for local use
```

## The data

Every price was read on 28 November 2026 from a named source — Best Buy's Black Friday press
release, PCMag's Black Friday tracker, Walmart's and Dell's deal pages — and each deal keeps that
source's URL and name, linked on its own page. Nothing is inferred from a "was" price the store
invented: `usual` is the price the source listed beside the sale price, and `save` and `discount`
are arithmetic on the two.

## License

MIT — see `LICENSE`.
