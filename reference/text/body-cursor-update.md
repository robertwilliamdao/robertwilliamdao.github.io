# Body text animation: update (block cursor, 4 columns)

Reference: `body-cursor-reference.html`. It opens on the chosen version, "Block cursor, 4 cols". Button "B0 · old" shows the previous Body A for comparison. The other buttons are rejected options or other lengths, kept only for comparison.

This **replaces the cursor shape** in the "Body A" spec in `CLAUDE.md`. The motion and timing stay. It applies everywhere Body A is used:
- the hero lede;
- section intros;
- The solution paragraph and status lines;
- card copy, if animated;
- any later body text.

## What changes

| | Before (Body A) | Now |
|---|---|---|
| Cursor | 3 squares, 6px, on a 7px pitch (1px gaps), centred on the line | A **block of 2 rows × 4 columns** of touching squares, as tall as the line |
| Square size | 6px | `S = floor(lineHeight × .86 / 2)`, same rule as the headline data-dot (about 12–13px for body 20–28) |
| Step | 7px | **S**: the reveal edge and the cursor move one square at a time |
| Switch-off at the line end | 3 squares, back first: 2 left at 0–60ms, the lead alone until 180ms | 4 columns, back first, one per 60ms: 3, 2, 1 left; the lead holds one extra beat; all off at 240ms |

**Exact switch-off rule** (n = 4, k = ms after the line end, step = floor(k / 60)):

`keep = step < n − 1 ? n − 1 − step : (k < n × 60 ? 1 : 0)`

## What stays (from CLAUDE.md)

- **Reveal:** the line reveals left to right; the block's lead column sits just past the revealed edge (+4px), and the other columns trail back over the revealed text.
- **Timing:** ease in-out, 480ms per line, lines 80ms apart, starting about 700ms after the headline.
- **Fade:** none. Squares switch off; they never fade.

## Geometry

- `H` = the line box height (whole px). `S = floor(H × .86 / 2)`. `top = round((H − 2S) / 2)`.
- **Rows:** 2, at y = `top` and `top + S`.
- **Columns:** at x = `lead − c × S`, for c = 0 (lead) to 3.
- **Overlap:** draw each square `S + 1` px so neighbours overlap by 1px and no seam can open at fractional zoom. These are the same rendering rules as the headline update: exact canvas size, overlap 1px.

## Colour by background

| Background | Block |
|---|---|
| Cream | orange `#E2572B` |
| Orange | ink `#1E1E1E` |
| Ink | cream `#E8E6E0` |

## Self-check

- Compare your build with the reference on the three backgrounds, at zoom 100%, 125% and 150%. There must be no seams inside the block.
- Check the hero lede (28), a section intro (20) and The solution intro (20). The block scales with the type size.
