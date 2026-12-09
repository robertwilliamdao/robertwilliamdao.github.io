# Airport section + industry cards: image and motion spec

## 0. Scope (read first)

**Take only the images and the motion from this package.** Everything already built on the site stays as it is:
- layout and sticky stacking;
- copy, the headline and body text effects;
- buttons and the cards' text side.

Do not rebuild those from the reference pages.

**What to add, in each block:**
- **Section-airport** (`757:66555`): the full-section image block.
- **Each industry card** in the current home frame `section-products-industries` (`761:81425`): cards `761:81552`, `761:82371`, `761:84305`, `761:85495`. Animate the `industry-image` block (676 × 759).

**Update:** card 04 has a new photo (substation transformer) and new dots. The access tables are now hidden in Figma, so there is no table motion on the cards.

Each block gets:
- the photo;
- the inspection frame;
- the dimmed outside;
- the tag;
- the halftone dots.

**Small motion on an element the site already has** (animate it in place; do not replace it): the airport section's spec table rows.

**Trigger:** each block plays **once, when it scrolls into view** (55% visible). This is already in `mountInspect()`.

**Phase:** motion is phase 3.

## 1. Files

**Read these:**
- this spec;
- `reference/inspect-motion.js` (112 lines). It is the source of truth for every number. Port it; do not re-derive it.

**Do not open:**
- `reference/fonts.css` (base64 fonts);
- the files in `reference/context/` (stills of the card text, only so the reference looks right).

**To watch it:**
- Serve the package folder over HTTP, for example `npx serve`, and open `reference/airport-reference.html` and `reference/industries-reference.html`. Scroll; Slow ×4 helps.
- Over `file://` the dots will not show, because the canvas cannot read the PNG.

**Assets** (in `assets/`):

| File | Size | What |
|---|---|---|
| `airport-photo.jpg` | 1512 × 1045 (1x) | Photo with Figma's 30% black overlay baked in. **1x only:** re-export at 2x from Figma (`757:66557`, with the dots group hidden) for production. |
| `airport-dots.png` | 79 × 41 | Dot map |
| `industry-0n-photo.jpg` | 1352 × 1518 (2x) | Photo with the 30% overlay baked in |
| `industry-0n-dots.png` | about 30–50 px | Dot map |

**The dot maps:**
- one pixel = one dot: RGB is its colour, A its opacity, and A = 0 means no dot;
- each map is 1.5–3.4 KB;
- the dots are drawn as squares on a canvas, so they stay sharp at any DPR;
- **do not use the Figma SVG dots** (hundreds to thousands of paths).

**Duplicate dots in Figma:** in cards 2–4, every dot is duplicated 2–4 times. The maps already compound the stacked opacity, so they match what Figma shows.

## 2. Component: `mountInspect(el, cfg)`

`mountInspect` creates three layers inside the image block:
- a photo layer;
- one overlay canvas;
- the tag text, as real text with an `aria-label`.

The block keeps the design size and scales with the site's existing layout.

**Config per block:**

| | Airport | Industry cards |
|---|---|---|
| Block | 1512 × 1045 | 676 × 759 |
| Frame (1px cream `#E8E6E0`) | x 558, y 207, 524 × 524 | x 128, y 169, 420 × 420 |
| Tag (orange `#E2572B`, ink text) | x 559, y 179, 234 × 28, Monark 14 | x 128, y 143, 234 × 26, Monark 12 |
| Outside dim | 20% black | 25% black |
| Dot grid (dot centres) | x 563.87, y 35.74, pitch 14.625, 79 × 41, size 8.83 | per card, below |
| Timeline | `T_AIRPORT` | `T_CARD` |

**Card dot grids** (x, y, pitch, cols × rows, size):

| Card | x | y | Pitch | Cols × rows | Size |
|---|---|---|---|---|---|
| 01 | 134.49 | 209.0 | 8.525 | 49 × 45 | 5.15 |
| 02 | 142.3 | 216.37 | 12.265 | 33 × 31 | 7.41 |
| 03 | 141.78 | 216.34 | 12.28 | 33 × 31 | 7.42 |
| 04 | 140.92 | 195.06 | 13.14 | 31 × 30 | 7.93 |

**Tag copy** (Figma updated): airport `AIRPORT 2103 / LIVE`; cards `GATE B12 / LIVE`, `VESSEL 4417 / IN TRANSIT`, `TRAM 150B / ON ROUTE`, `TX-218 / LOAD 92%`. The code is right-aligned, 12px from the right edge. Read the copy from the CMS or content file if the site has one. B12, 4417, TX-218 and 92% are **invented**; Mai may replace them.

## 3. Motion

Times are in ms after the block enters view.

| | Airport | Cards | Easing | What |
|---|---|---|---|---|
| Photo | 0–1400 | 0–1200 | power3.out | Fades up from ink `#1E1E1E` and settles from scale 1.06 to 1. |
| Frame | 500–1150 | 300–950 | power3.out | Lines run **straight out of the top-left and bottom-right corners** to the other two corners, in one move with **no pause at the start**. There are no corner marks first. |
| Outside dim | 900–1400 | 700–1200 | power3.out | 0 to 20% / 25%. Attention goes inside the frame. |
| Tag block | 950–1250 | 750–1050 | power3.inOut | The orange block wipes in from the left. |
| Tag label / code | 1150 / 1350 | 950 / 1150 | linear | Types on, characters revealed by progress. |
| Dots | 1200–2300 | 1000–2000 | linear `p` | **Soft clusters.** Each dot has a seeded threshold (big value-noise .55 + detail .25 + grain .2, normalised). While `p` is within .06 past its threshold, the dot shows as a 2px cream point at 50%. After that it fades into its square and colour. |
| Spec rows | 1500 + 90 per row, 300 each | | power3.out | Airport spec table only: the opacity goes 0 → 1, and the dotted leader scales out from the left. |

**Mai's sign-off on these choices:**
- the cluster dots (not the scan);
- the two-corner frame with no pause;
- no blinking, no bounce, and no idle loop once done.

## 4. Build notes

- **Hook into existing DOM.** `rowsMotion()` takes the airport spec rows that already exist in the site's markup. Mark the leaders `data-leader`, or adapt the selector.
- **Trigger:** one `IntersectionObserver` per block at threshold .55. It plays once and is never re-triggered on scroll-up.
- **Sticky cards:** the observer still works. Each card plays when it slides up into view over the one before.
- **`prefers-reduced-motion`:** draw the end state (`draw(1e6)`), with no motion.
- **Before it plays:** the block shows ink `#1E1E1E`, so nothing pops when JS loads late. Keep the block's background ink.
- **Performance:** each block is one canvas, and its loop stops at `T.end`.

## 5. Open items (variables; list them in your report)

- **Production photos:** re-export the airport photo at 2x.
- **Tag numbers:** the invented B12, 4417, TX-218 and 92%.
- **Access tables:** they are hidden in Figma now. If they come back, ask Mai for their motion.
- **Stray airport dots:** 11 dots sit outside the frame, top right. They are kept as in Figma.

## 6. Self-check (keep it light)

- **Screenshots:** two pairs next to the reference: airport mid-dots (about 1.6s) and card 02 finished.
- **Scroll check:** scroll fast through all 4 cards. Each plays once and the end states are correct.
- **Reduced motion:** the end state shows with no motion.
