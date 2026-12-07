# Buttons: pixel-fill hover spec

**Reference:** open `reference/buttons-hover-reference.html` in a browser and hover the buttons. The logic is in `reference/buttons-hover.js` (about 70 lines), which is the source of truth for every number. Port it; do not re-derive it.

**Do not open `reference/fonts.css`.** It is about 150 KB of base64 font data, used only so the reference shows the right font. Use the site's own Monark files.

Phase: motion is phase 3. It applies site-wide to two button types.

## 1. Which buttons

| Type | Figma | Size in Figma | Idle | Hover end state |
|---|---|---|---|---|
| Primary | `cta-demo` (for example `609:13656`). Also hero `276:133513` and the other instances. | Widths vary (254–890), height 78 or 80, one at 64 | Ink fill, cream label, 2 × 2 orange icon | Kraft `#C7AE90` fill, ink label, ink pixel arrow |
| Secondary | `item-link` (`530:79443`, 290 × 52; also 212 × 52 and 290 × 44), `industry-link` (`455:21275`, 225 × 54) | | No fill, 1px ink outline, ink label, 2 × 2 ink icon of 3px dots | **S1 (default):** ink fill, cream label, cream arrow. **S2 (flag):** kraft fill, ink label, ink arrow |

Build one component with these as options, not one per button. Take the sizes, label type and icon position from each Figma instance. The motion adapts to any size (section 2).

## 2. The motion

**Pixel grid**
- The button is cut into **4 rows**. Pixel size = button height ÷ 4, so a 78px button gets 19.5px pixels and a 52px one gets 13px. The number of columns is `ceil(width ÷ pixel)`.
- Each pixel has a fixed threshold in 0–1. The mix is column bias .25 + big value-noise .35 + mid value-noise .22 + grain .18, normalised to .03–.97, as in `prep()`.
- Seeds are fixed, so a button looks the same on every hover.
- The result: pixels break through in **soft clusters**, leaning left to right. This is the same mix as the What we do break-up.

**Progress `p`**
- `p` goes 0 → 1 on hover in **420ms** and 1 → 0 on leave in **320ms**. It moves at a constant rate, with no easing.
- If the pointer leaves mid-way, it turns around from where it is (see `go()` / `tick()`).

**Pixels**
- A pixel shows when `p >` its threshold. It is solid, 100% opacity, and appears with no fade and no scale.
- To avoid seams, draw each pixel at `floor` position with size `ceil(pixel) + 1`.

**Label and icon colour**
- Where a pixel covers the label or the icon, that part takes the hover colour (cream on ink, or ink on kraft). Everywhere else it keeps its idle colour.
- The colour switches pixel by pixel as the fill passes. The reference does this with a buffer canvas and `source-atop`.

**Icon to arrow**
- The arrow sits on a 5 × 5 grid of icon-dot-size pixels (7px on the primary, 3px on the secondary), centred on the icon.
- The 4 icon dots slide (power3 in-out) into 4 points of the arrow over `p` 0 → .55.
- 5 more dots fade in one after another from `p` .45, .07 apart, each over .12.
- The `ARROW` table in the JS lists the cells; its first 4 are where the icon dots go.

**Outline:** on the secondary, the 1px outline stays on top the whole time.

## 3. How to build it

**Rendering**
- Use one small canvas per button, sized to the button at device pixel ratio (max 2), behind or instead of the label.
- Keep the real label as text in the button for accessibility and SEO. It can be visually hidden while the canvas draws it, or you can draw only the pixels on canvas and switch the label colour with a CSS clip. Choose the lighter one, and say which in your report.
- Only animate while `p` is changing. There is no idle loop.

**Input**
- **Touch:** no hover. Show the idle state, and run the hover on press only if it does not delay navigation.
- **Keyboard:** `:focus-visible` plays the hover in; blur plays it out. Keep a visible focus ring as well.
- **`prefers-reduced-motion`:** no pixels or arrow motion. Swap straight to the end state on hover.

## 4. Open items (variables; list them in your report)

- **Secondary fill:** S1 ink (default) or S2 kraft.
- **Primary on cream:** if a `cta-demo` sits on cream, check that kraft still reads.
- **Durations:** IN 420 / OUT 320.

## 5. Self-check (keep it light)

- Hover one primary and one secondary at 1512.
- Take one screenshot of each, mid-hover (about 40%) and at the end, next to the reference at the same `p`. The reference exposes `canvas.__at(p)`.
- Leave mid-way and confirm it turns around without a jump.
