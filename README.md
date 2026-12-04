# 月下戲面 Moonlit Masquerade

A poker roguelike deckbuilder for the browser, themed around Chinese opera masks and a night market.
撲克牌型 × 戲曲面具的八夜挑戰：用撲克牌型拿分，收集面具，撐過八個夜晚。

Plain HTML + ES modules + CSS, no build step. The opera-mask portraits, the J/Q/K figures, the card back and the
night-market backdrop are paintings in the style of the Qing court opera albums (清宮戲曲人物畫冊), painted locally with
the open model Animagine XL 4.0 (CreativeML Open RAIL++-M) by `tools/art.py` into `img/`. Pips, constellations and
talismans are drawn in SVG by code, and the old SVG drawings stay under the paintings as a fallback.
Every sound is synthesized with Web Audio.
Bilingual: 繁體中文 / English (follows the browser language; switch on the title screen or with `?lang=zh` / `?lang=en`).

![screenshot](thumb.jpg)

## How to play / 玩法

- **Eight nights, three watches each.** Each night has a Dusk watch, a Midnight watch and a Dawn boss with a
  special rule. Reach each watch's target score before you run out of hands. Survive the Eclipse on night 8 to win.
  每一夜有初更、三更與五更頭目三關，在出牌次數用完前達到目標分數就能過關。
- **Play or discard.** Select up to 5 of your 8 cards. *Play* scores them as a poker hand, *Discard* swaps them
  for new cards. You get 4 hands and 3 discards per watch.
- **Score = Chips × Mult.** The hand type gives base Chips and Mult; each scoring card adds its value
  (2–10 face value, J/Q/K 10, A 11); masks, enhancements and levels add more.
- **Masks (面具).** 41 original masks with passive effects; wear up to 5. They trigger left to right,
  so order matters (tap a mask to move or sell it).
- **Night market (夜市商店).** Clearing a watch pays a reward, $1 per unused hand and interest ($1 per $5, max $5).
  Buy masks, **constellations (星宿)** that level up a hand type, and one-use **talismans (符咒)**
  that gild, inlay, kindle, dye, raise, burn or copy cards.
- **Bosses.** Drunken Moon, Silent Stage, Rising Tide, Broken Kite, Lone Shadows, Cracked Gong, Frost Night,
  Half Moon, Lantern Thief, Fog Lock, and the final Eclipse.

Controls: mouse or touch (tap cards, then Play / Discard). Keyboard: `1`–`8` select, `Enter` play,
`D` discard, `S` sort, `Esc` close. Tap during scoring to fast-forward. Animation speed and sound are in the menu.

The current run and best results are saved in `localStorage`.

## Files

| Path | What |
| --- | --- |
| `index.html` | Page shell |
| `css/style.css` | Layout and look (responsive: desktop, phone portrait and landscape) |
| `js/main.js` | UI: screens, rendering, input, score animation |
| `js/engine.js` | Run state machine, scoring, shop, save/load (pure JS, also runs in Node) |
| `js/cards.js` | Card helpers and the poker hand evaluator |
| `js/data.js` | Hand values, targets, bosses, masks, constellations, talismans |
| `js/art.js` | SVG art for cards, masks, constellations, talismans and the logo, with the paintings laid over it |
| `tools/art.py`, `img/` | paints the opera portraits, court cards, card back and backdrop (local GPU) |
| `js/audio.js` | Web Audio sound effects |
| `js/i18n.js` | 繁體中文 / English strings and the tutorial |
| `js/storage.js` | Guarded `localStorage` helpers |
| `tools/test-engine.mjs` | Node tests: evaluator and scorer for every hand type, masks, save/load, bot runs |
| `tools/test-browser.cjs` | Headless Chrome test (puppeteer-core): screenshots and full bot runs through the UI |
| `thumb.jpg` | 960×540 thumbnail |

Run the tests with `node tools/test-engine.mjs` and `node tools/test-browser.cjs [screenshotDir]`
(the browser test expects `puppeteer-core` and Chrome at the paths at the top of the file).

## Licence

MIT — see [LICENSE](LICENSE). © 2026 ywchen0711
