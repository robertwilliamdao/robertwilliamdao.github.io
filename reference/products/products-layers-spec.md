# Products: layer stack graphic motion spec (v2.1, desktop + mobile)

This version replaces v1. **What changed since v1:**
- **One animation per click:** a jump of several layers is now a skip, not a chain of single steps.
- **Retarget mid-way:** a click during an animation retargets it from where it is, with no flash.
- **Going down:** runs 1.2× faster.
- **v2.1, mobile:** a 2-level window version (section 7), with the same engine behind a flag.

**Files to read:**
- this spec;
- `reference/products-layers.js` (about 270 lines; desktop and mobile in one), which is the source of truth for every number. Port it; do not re-derive it.

**Do not open:**
- `reference/svg-data.js` (1.3 MB): the 4 SVGs as strings, for the reference page only;
- the `svg/*.svg` files: these are the production assets. Only inline them.

**Do not open `reference/fonts.css`** either: it is base64 font data for the mobile reference page.

**To watch it:**
- desktop: open `reference/products-layers-reference.html` and click the tabs;
- mobile: open `reference/products-layers-mobile-reference.html` and tap the accordion rows.

Slow ×4 helps on both.

**Figma:**
- Section: `section-products-industries` (`530:79287`).
- Graphic: `product-graphic` (`530:79294`, 736 × 700). In Figma it is a placed image; use the SVGs instead.
- The accordion `product-accordion` (`530:79310`) drives it: MX-01 strata Foundation, MX-02 Marketplace, MX-03 Governance, MX-04 AI Agents.

**Phase:** motion is phase 3.

## 0. Not for production

- **Tab list:** the reference's tab list stands in for the accordion.
- **Dev buttons:** Replay, Auto-cycle, Slow ×4, and "Skipped layer: fade / sweep".
  - **Ship fade.** Sweep was a test; you can drop that code (`SKIPFX`, the clip paths and the sweep lines).
- **Page layout:** the reference's own.

## 1. The assets

Four SVGs stack bottom to top:

| Level | Product | SVG |
|---|---|---|
| 0 | strata Foundation | `svg/product-layers.svg` |
| 1 | Marketplace | `svg/data-shelf.svg` |
| 2 | Governance | `svg/rule-book.svg` |
| 3 | AI Agents | `svg/AI-layer.svg` |

**What each SVG holds:** SVG *n* is the finished state of level *n*. It already contains:
- the levels below it, in one `<g opacity="0.3">` each (`dim[k]` = level *k*);
- their full-ink outlines;
- the empty levels above, as 18% ghost outlines;
- the box's full-ink vertical edges (the risers).

**Inline them;** `<img>` cannot be animated. `build()` sorts the new layer's elements by their Figma attributes:
- plane, outline, dot, diag, line, cell;
- risers, the dim groups, and the lower outlines (tagged with their level).

**Re-export check:** if Figma re-exports an SVG, keep the same attributes. Log the count per kind once to check.

## 2. Building one layer (up one level)

**Mai's rules, which must hold:**
- **Calm, industrial:** every stage eases (power3), the stages overlap, and there is no bounce, scaling or blinking.
- **Still when done:** a finished layer has no idle loop.
- **Level 0 never builds.** It is simply there.
- **Ghost frame stays:** while a level builds, its 18% ghost frame stays visible behind it.
- **Lines grow from 4 corners:** a 4-corner shape grows out of its corners, like the hero preload.

**Timeline** (code ms; everything runs at `BASE = 1/1.2`):

| Code ms | Stage |
|---|---|
| 0–300 | The level below steps from 100% to 30%. |
| 120–640 | Risers grow up from the level below to the new layer's corners. |
| 470–970 | The 4 diamond edges run in from the left and right corners to the back and front. |
| 820–1080 | The plane fades in. |
| 860 + 1.4 × (distance in px from the layer's top) | Dots fade in, 220ms each. |
| 920–1440 | The diagonals draw along their length. |
| 1000–1420 starts, 480 each | Lines grow, top to bottom. |
| 1150–1670 | Cells switch on row by row, back to front, 200ms fade each. Orange cells are 80ms behind their row. |

## 3. Moving through the stack

**One click = one animation, any distance.** The same build covers every move, read as "build level *n* from base *b*":

| Click | Animation |
|---|---|
| Up, any number of levels (1→2, 1→4, 2→4) | `build(target, 'build', current)`, played forwards. |
| Down, any number of levels (4→3, 4→1, 3→1) | `build(current, 'build', target)`, played **backwards**, at **1.2× the up speed** (`DOWN`). Then show the target's SVG, finished. |

**A skip** (2 or more levels apart):
- **The climb:** the risers climb past the levels in between. Each extra level adds **260ms** to the climb (`X`), and every later stage waits for it.
- **Levels in between:**
  - As the risers pass each one, its dim group fades in to 30% over **380ms** (`SWEEP`). The timing comes from solving the rise curve for when the edges reach that level (`tp`).
  - Its full-ink outline goes from an 18% ghost to full at the same time.
  - Going down, the same plays backwards: each level fades to empty and its outline drops back to a ghost.
- **Going down reads as:**
  1. the top layer's items go;
  2. its edges retract to the left and right corners;
  3. the line runs straight down the box's vertical edges;
  4. the levels in between fade to empty as it passes;
  5. the target layer comes back to 100%.

**Retarget mid-animation** (`go()`): never go back to the start and rebuild, because that flashes the lower layers. From exactly where it is:
- **Target at or above this build's top:** head up (turn round if going down).
- **Target = this build's base:** play the build backwards.
- **Otherwise, the risers are at or above the target:** rebuild as `build(top, 'build', target)` at the same moment, and play it backwards to the target.
- **Otherwise, the risers are below the target:** rebuild as `build(target, 'build', base)` at the same moment, and carry on up to the target.

"Same moment" means the rise maps level for level (`invEio`), and the later stages shift by the difference in `X`. Set `t0` **after** the rebuild, so the DOM work does not skip time.

## 4. Accessibility and devices

- **`prefers-reduced-motion`:** swap to the finished SVG of the open item.
- **Graphic:** `aria-hidden="true"`. The accordion is the real, keyboard-accessible control.
- **Mobile:** see section 7.

## 5. Open items (variables; list them in your report)

- **Speeds:** `BASE` (1/1.2), `DOWN` (1.2), skip climb `X` (260ms per extra level) and `SWEEP` (380ms).
- **Closed accordion:** what shows if every item is closed. Keep the last layer and ask Mai.

## 6. Self-check (keep it light)

**Motion checks** (log the final level each time):
- 1→4, then 4→1.
- 1→4, then click 2 at about 0.3s and at about 0.7s.
- 4→1, then click 4 straight after.

**Screenshots:** 3 pairs, your build next to the reference with Slow ×4:
- mid-skip going up;
- mid-skip going down;
- the finished level 4.

**Performance:** fps during a 1→4 skip at 1512.

**Mobile, at 393:**
- 2 screenshots next to the mobile reference: step 3 finished, and 2→3 mid-slide.
- Check that the verticals never show below the bottom layer.

## 7. Mobile: 2 levels at a time

**Figma:** `section-products-industries / mobile 393` (`677:27598`), accordion `677:27604`. The graphic is `Frame 365` (`677:27665`, 327 × 300), with the stack at 280 wide. It sits inside the open accordion item. Only step 1 is drawn in Figma; the other steps follow these rules.

**What shows:** a fixed window of 2 levels, a bottom slot and a top slot.

| Step | Bottom slot | Top slot |
|---|---|---|
| 1 | Foundation | Empty level (ghost frame), as in Figma |
| 2 | Foundation at 30% | Marketplace |
| 3 | Marketplace at 30% | Governance |
| 4 | Governance at 30% | AI Agents |

The window's bottom level is `wb = max(0, step index − 1)`, 0-based.

**How it is built** (`MOB` flag, `mobPrep()` / `mobFrame()`): the same `build()` and the same timeline as desktop, plus three things.
1. **Camera:** every element moves in one group, translated by `LIFT × wb`. The `viewBox` is cropped to the 2-level box.
2. **Clip:** a hexagon, the 2-level box outline: the top slot's back corner and sides, down to the bottom slot's sides and front corner. The box's verticals therefore stop at the bottom layer.
3. **Level fade:** every level-bound element (dim groups, full-ink outlines, ghost and box diamonds) is tagged with its level. Its opacity is multiplied by its visibility in the window: 1 inside, fading out over one level outside.

**Motion:** `wb` moves with the box edges: `wb = max(0, base − 1 + lv)`, where `lv` is the rise progress in levels.
- **1 → 2:** the window does not move. Marketplace builds into the empty top slot.
- **2 → 3 and 3 → 4:** the stack slides down one level while the edges climb. The old bottom layer fades out through the bottom of the window, and the old top layer settles into the bottom slot at 30%.
- **Going down:** the reverse playback; the stack slides up and the lower layer comes back in.
- **Skips and retargets:** these behave as on desktop. The stack slides through the levels in one move.

**Build note:** turn mobile on with the same breakpoint as the mobile layout. When the open accordion item changes, the graphic moves into the newly opened item and plays from the previous step, so it never restarts from step 1.
