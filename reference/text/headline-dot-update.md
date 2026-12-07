# Headline data-dot: update (no gap, solid)

Reference: `headline-dot-reference.html`. It opens on the chosen version, C. Button A shows the old version for comparison only. B and D were rejected.

This **replaces the gap rule** in the headline data-dot spec in `CLAUDE.md`. Everything else in that spec stays as it is. The change applies everywhere the headline data-dot is used:
- section headlines on cream;
- the hero headline (ink dots on orange);
- MAP CONTEXT in The solution (orange dots on ink);
- any later headline.

## What changes

| | Before | Now |
|---|---|---|
| Gap between dots | 2px | **0**. Dots touch and read as solid blocks. |
| Dot size | `S = floor((H × .86 − 2) / 2)` | `S = floor((H × .86) / 2)`. Pitch = S. |
| Opacity | solid | solid (unchanged) |

## What stays (from CLAUDE.md)

- **Dots:** 2 rows, together about 86% of the line height, vertically centred.
- **In:** 520ms, power3.out, ragged front (`col × .82 + rand × .18`). About 5% of dots are skipped.
- **Hold:** 60ms.
- **Out:** 560ms, looser front (`col × .6 + rand × .4`). The text shows where dots clear.
- **Stagger:** lines 140ms apart.
- **Backing:** each dot paints a background-colour backing over its cell, so no text peeks through.

## Dot colour by background

| Background | Dots | Backing |
|---|---|---|
| Cream `#E8E6E0` | orange `#E2572B` | cream |
| Orange `#E2572B` | ink `#1E1E1E` | orange |
| Ink `#1E1E1E` | **orange `#E2572B`** (new rule; ink backgrounds had no rule before) | ink |

## Rendering rules (these remove hairline seams; keep all three)

With no gap, any seam shows. Mai saw one in the first build. All three causes are fixed in the reference:

1. **Size the canvas exactly.** Round the line box to whole px (W, H). Set `canvas.width/height = W/H × devicePixelRatio`, and set the CSS size to **exactly W × H px**. Never use `width: 100%` on a fractional line box: the canvas gets resampled and seams appear.
2. **Draw in two passes.** First draw every visible dot's backing, then every dot. If backings and dots are drawn in turn, a later backing cuts 1px off a dot that is already drawn.
3. **Overlap by 1px.** Draw each dot `S + 1` wide and high, so it overlaps its right and lower neighbours. Antialiasing at fractional zoom (125%, 150%) then cannot open a gap.

## Self-check

- Run the reference and your build side by side on the three backgrounds, at browser zoom 100%, 125% and 150%. Look for any seam between dots and between the two rows.
- Check the hero headline, one cream section headline and MAP CONTEXT in your build.
