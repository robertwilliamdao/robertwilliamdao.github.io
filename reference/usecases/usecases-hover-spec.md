# What your teams ask strata: card hover spec (pixel fill, no gap, solid)

Reference: `usecases-hover-reference.html`. Hover the cards. It opens on the chosen version: pixels "C · No gap · solid", text "Follows the pixels". The other buttons are rejected options, kept only for comparison. "Slow ×4" is a dev tool.

Figma:
- Default: `530:80258` (`section-use-cases`).
- Hover colours: `551:119526`. Card fills: 01 `#E2572B`, 02 `#C7AE90`, 03 `#A9B0B4`, 04 `#9C9F86`, 05 `#3E8960`. All content on a hovered card is ink `#1E1E1E`.

Phase: motion is phase 3. This is the same pixel language as the What we do → The solution break-up, run top to bottom inside one card.

## 0. Not for production

- **The art in the reference is Figma screenshots** drawn on a canvas. Build each card from the real Figma nodes.
- **Cards 04 and 05 default:** Figma exports them empty (they sit outside the section's clip). The reference rebuilds their dark version from the hover frames. Take the real default from Figma, and ask Mai if those two frames are not finished.

## 1. Build

**Two layers per card**, both real DOM, the same size, stacked:
1. **Default layer:** dark card, cream text and art, orange accent square.
2. **Hover layer:** card colour, ink text and art. Clipped by `clip-path: path(…)` made of the pixels filled so far.

Text and art change colour exactly where the pixels have landed; nothing else animates.

**Pixel grid**
- 15 columns across the 504px card: `S = 33.6px`, so 18 rows (the last row is cut by the card's bottom edge).
- **Snap every pixel's edges to whole px:** `x0 = round(c × S)`, `x1 = round((c + 1) × S)`, same for y. Adjacent pixels then share edges exactly and no seam can open (no gap means any seam shows).

**When each pixel fills** (copy `noiseField()` and `rng()` from the reference so it matches exactly)
- `th = ((row + .5) / rows) × .40` (top first) `+ big × .32` (clusters) `+ mid × .16` (crumbly edges) `+ rand × .12`.
  - `big`: smooth value noise, cell 6 pixels, sampled at the centre of the pixel's 3 × 3 group.
  - `mid`: smooth value noise, cell 2 pixels.
- Normalise to .03–.97.
- **Seeds per card (index i from 0):** big `31 + 7i`, mid `41 + 7i`, random `51 + 7i`. Each card breaks up differently.

**Progress**
- Each card has a progress `p` (0–1) that moves toward a target, linearly:
  - **Pointer enters:** target 1, fills in **600ms**.
  - **Pointer leaves:** target 0, clears in **450ms**. Pixels clear in reverse order (bottom first), so the colour draws back up.
  - Leaving mid-fill reverses from where it is.
- A pixel is filled while `p ≥ th`. Solid, no gap, no inset, no opacity steps.
- **Rebuild the clip path only when the set of filled pixels changes.**

**Devices**
- **Touch:** a tap toggles the card's fill.
- **Keyboard:** focus on a card acts as hover, and the card needs a visible focus style.
- **`prefers-reduced-motion`:** switch between the two layers at once, no pixels.

## 2. Carousel (in the reference, confirm with Mai)

- The arrows move the track one card (504px) per click, 700ms, ease in-out cubic.
- The previous arrow is dimmed at the start, the next arrow at the end.
- Figma has no motion spec for this, so treat it as a placeholder.

## 3. Self-check

- Hover each card at 1512, at zoom 100% and 150%.
  - **Mid-fill:** no seams between pixels.
  - **Full fill:** a flat card colour, with every pixel edge gone.
  - **Leaving mid-fill:** the fill reverses smoothly.
- Report fps while sweeping the pointer across all 3 visible cards quickly.
