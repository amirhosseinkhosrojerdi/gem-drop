# Gem Drop

[![ci](https://github.com/amirhosseinkhosrojerdi/gem-drop/actions/workflows/ci.yml/badge.svg)](https://github.com/amirhosseinkhosrojerdi/gem-drop/actions/workflows/ci.yml)
![JavaScript](https://img.shields.io/badge/JavaScript-ES2022_modules-f7df1e)
![No dependencies](https://img.shields.io/badge/dependencies-none-brightgreen)

A small puzzle game for the browser, in plain JavaScript, HTML and CSS: no
framework, no build step, no dependencies.

**[Play it](https://amirhosseinkhosrojerdi.github.io/gem-drop/)**

![Gem Drop](docs/screenshot.png)

## How to play

- Tap a gem. It disappears together with its neighbours above, below, left and
  right that have the same colour. Each gem is one point.
- The gems above fall down, and new ones drop in from the top.
- You have **5 turns**. Clearing **4 or more** gems at once gives the turn back.
- Choose a 6×6, 8×8 or 10×10 board. The best score for each size is saved in
  the browser.

## How the code is organised

```
index.html         the page: controls, score bar, board, game-over card
style.css          layout, gem animations, reduced-motion support
src/rules.js       the rules, on plain arrays; no DOM
src/main.js        the page: draws the board, handles clicks, animates turns
src/sound.js       sound effects generated with the Web Audio API
tests/             tests for the rules (node:test)
img/               the six gems (SVG)
```

The main idea is that **the rules never touch the page**. `rules.js` works on
a grid of colour names and returns what happened in a turn:

```js
const turn = playTurn(game, row, column);
// { cleared: [[2, 3], [1, 3], [2, 4]], fallen: [...], points: 3, bonus: false, over: false }
```

`main.js` uses that result to animate the turn: it marks the cleared gems, waits
450 ms, then lets the gems fall. Because the rules are plain functions, they can
be tested in Node without a browser, and the randomness is passed in as a
function so the tests can make it predictable:

```js
dropColors(grid, () => 0.99);   // every new gem is purple
```

Some details:

- **One click listener** for the whole board (event delegation). The clicked
  gem comes from `event.target.closest('.gem')` and its position from
  `data-row` / `data-column`.
- **Falling in one pass per column.** A write pointer starts at the bottom of
  the column and every gem is copied down to it; the cells left above are
  filled with new gems.
- **Only changed cells are animated.** `findFallenCells` returns, per column,
  the cells from the top down to the lowest cleared one.
- **No sound files.** Each effect is two to four oscillator notes made with
  the Web Audio API. Browsers allow sound only after the first tap, so the
  `AudioContext` is created then.
- **Accessible**: gems are real buttons with labels (`red gem, row 2, column
  5`), the status line is an `aria-live` region, and animations are turned off
  for people who prefer reduced motion.

## Run it

ES modules don't load from `file://`, so serve the folder:

```bash
npm start          # same as: python3 -m http.server 8000
# open http://localhost:8000
npm test           # 14 tests for the rules, Node 20 or newer
```

## Background

I first wrote the game logic for the console, then built a web version with
the DOM and events. Later I rewrote it for my website: the rules became an ES
module with tests, the sounds moved to the Web Audio API, and I added board
sizes, a best score, animations and keyboard and screen-reader support.

## License

Copyright (c) 2026 Amirhossein Khosrojerdi. All rights reserved. See [LICENSE](LICENSE).
