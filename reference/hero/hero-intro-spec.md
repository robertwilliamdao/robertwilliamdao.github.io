# Hero intro: animation spec

Reference: `hero-intro-reference.html` (open it in a browser; it is the source of truth for anything this spec leaves out).
Figma: fileKey `bGMjOug1bNT9MqdGCYwUnM`, desktop page `530:74386`, hero graphic `600:2676`.
Phase: motion is phase 3. Do not build this before the static hero passes its Playwright check.

## 0. What the reference is and is not

- The reference redraws the graphic on a canvas from a Figma screenshot. Its geometry is approximate. **Geometry comes from Figma, timing and behaviour come from the reference.**
- The timing panel (bottom left: gantt, playhead, Pause, 1×/0.5×/0.25×) is a **dev tool. Do not ship it.** Use it to compare your build against the reference frame by frame.
- Fonts are embedded as base64 in the reference only so it runs standalone. Use the project's font files.

## 1. Build approach

1. Export the hero graphic from Figma as SVG with "Include id attribute". Name the groups: `grid`, `lattice`, `axes`, `layer-1` (base), `layer-2`, `layer-3` (top), `matrix`, `nodes`.
2. One GSAP master timeline for the intro (t = 0 when `document.fonts.ready` resolves). All times below are seconds on that timeline.
3. Plugins: DrawSVG for strokes, SplitText is not needed here (headline and lede use the signed-off text animations already in `CLAUDE.md`).
4. Performance check: the lattice has about 840 crosses and the field has about 44 moving nodes with trails. If SVG drops below 60fps on the 1512 viewport, move `grid`, `lattice` and `nodes` to a canvas layer under the SVG and keep the stack and matrix in SVG. Say which you chose in your report.
5. The stage is designed at 1512×982. Graphic origin (top-plane centre): starts at **(756, 469)**, ends at **(1067, 453)**. Scale positions with the section's layout at 1280 / 1440 / 1920 / 2560.

Eases: `power3.out` = eo, `power3.inOut` = eio, `power3.in` = node exit.

## 2. Timeline

| t (s) | What | Detail |
|---|---|---|
| 0.10 → 2.58 | Grid lines ripple out | Each grid line k (|k| = 0…24 cells from the main axis) grows outward from the axis in both directions. Start `0.10 + |k| × 0.045`, duration 1.4, power3.out. Ink at 14%. |
| 0.50 → 1.52 | Lattice crosses | Each cross starts at `0.50 + d × 0.055` (d = Chebyshev distance in cells from centre) and grows from a point to a 3px cross over 0.25s. Ink at 55%. |
| 0.20 → 1.70 | Main axes | 4 axes run out from the centre, power3.out, ink 50%. Plus a dashed vertical up and a solid vertical down from the stack, ink 25–30%. |
| 0.80 → 1.20 | Base plane draws | Outline grows from its **4 corners at once**; each corner's two edges meet at the edge midpoints. A 3px square tick sits on each corner while it grows. Fill is orange once closed. |
| 1.15 → 1.35 | Middle plane draws | Same corner growth, at the base position. |
| 1.35 → 1.90 | Middle plane lifts | Rises one gap (DZ = 53px in the reference) out of the base, power3.out. |
| 1.55 → 1.75 | Top plane draws | Same corner growth, on the middle plane. |
| 1.75 → 2.45 | Top plane lifts | Rises one gap out of the middle plane, power3.out. The 3 dashed corner verticals (dash 2/3) stretch from base to top as the planes lift. |
| 1.90 / 2.45 | Front-edge dots | After each plane settles, its 11 front-edge dots tick on, one every 0.025s. Base dots at 45%, middle at 90%. |
| 2.30 → 2.70 | Back-corner riser | Dashed vertical (110px) draws up from the top plane's back corner. |
| 2.45 → ~4.10 | Top matrix (11×11) | Cell start `2.45 + hypot(i, j) × 0.055 + random(0…0.12)`, so the wave spreads from the back corner. Per cell: 0–0.22 a 2px data point drops 36px onto the cell with a 10px trail. 0.22–0.42 the cell outline (60% of cell) draws. At 0.46 the solid core (22% of cell) turns on, blinks off at 0.46–0.52 and 0.58–0.64, then locks. |
| 3.00 → ~6.90 | Nodes arrive | See section 3. |
| 3.10 → 4.00 | Graphic moves right | Origin (756, 469) → (1067, 453), power3.inOut. At the same time the left side is masked: the clip's left edge goes 0 → 622px with the same progress. |
| 3.80 → 4.40 | Divider hairline | x = 622, scaleY 0 → 1 from the top, power3.out. |
| 3.95 → 4.55 | Nav hairline | y = 53, scaleX 0 → 1 from the left, power3.out. |
| 4.20 | Logo | Switches on (no fade). |
| 4.28 + i × 0.06 | Nav items | Switch on left to right. |
| 4.60 → 5.00 | Active nav cell | Products cell fill scaleX 0 → 1 from the left, power3.out. |
| 4.30 + i × 0.14 | Headline | Data-dot reveal per line, **ink dots on orange** (spec in `CLAUDE.md`). |
| 5.00 + i × 0.08 | Lede | Body A pixel cursor per line, ink squares (spec in `CLAUDE.md`). |
| 5.10 + i × 0.05 | Spec table rows | Clip reveal left → right, 0.4s each, power3.out. |
| 5.10 → 5.80 | Radar | Solid strokes draw in (DrawSVG), power3.out. Dotted rings switch on at 20% progress. Data-point circles switch on from 5.50, one every 0.04s. |
| 5.20 → 5.70 | CTA bar | Rises: clip from the bottom, power3.out. |
| 5.80 | Interaction on | Hover and click become live (section 4). |

The intro ends visually at about 6.9s, when the last node reaches home.

## 3. Nodes

**Placement** (seeded random so every load looks the same)
- On lattice points, about 44 of them, within the visible field at both the start and end positions.
- Minimum spacing 2.3 cells between nodes.
- **Keep-out zone:** no node, route, drift step or exit path may touch the stack (top plane extruded down to the base, plus a margin). The reference's `onStack()` is the rule.

**Arrival** (each node starts at `3.00 + r × 1.6`, r = 0…1)
1. **Grow, 0.5s, power3.out.** The node starts on a lattice point as a 2-unit **solid** square, the size of a lattice mark, so it reads as a grid dot. It scales to the full 14-unit hollow iso square. The solid fill fades out as it grows (opacity 1 − g); the outline fades in (opacity min(1, 3g)). The lattice cross stays visible underneath.
2. **Travel, 1.8s, power3.inOut.** An L-shaped route on grid lines: 2 cells, turn at a lattice point, 1 cell (or 1 then 2). The route starts where the node grew.
3. **Trail.** Dotted (dash 1/3), ink 22%. The tail follows the head and starts 0.6s later, so the trail retracts and is gone when the node lands.

**Drift** (starts as soon as a node lands)
- One grid cell at a time in one of the 4 grid directions, 2.6–4.4s per step, power3.inOut.
- Wait 0.8–3.4s between steps.
- Never more than 2 cells from home, never into the keep-out zone.

## 4. Interaction (from 5.8s)

The field is the right panel (x > 640) outside the stack.

**Hover over the stack:** the 3 layers lift apart; the gap grows to 145% of DZ. Ease toward the target, about 0.3s; return the same way.

**Hover over the field:**
- A reticle snaps to the nearest lattice point outside the stack and eases there (about 0.1s). Reticle: hollow iso square 18 units, solid core 6 units, 4 ticks along the grid directions from 15 to 22 units.
- Every node within 3.2 cells connects to the reticle with a dotted grid route (along u first, then v), ink 45%.
- Reticle and connectors fade in about 0.15s, out the same.

**Click on the field: drop a node**
- A new node appears on the lattice point under the reticle, with the same 0.5s grow as the intro (dot → hollow square). It then drifts like the others.
- If a node already sits on that point, that node leaves first (exit below).
- No node is dropped on the stack.

**Cap, so clicking a lot never fills the design**
- At most **48 nodes** on screen (the 44 from the intro + 4).
- Every click still drops a node. When the count goes over 48, the **oldest** nodes leave until it is back to 48.
- **Exit:** the node runs straight along one grid line, in whichever of the 4 grid directions points most away from the stack, 30 cells over 1.6s with `power3.in` (slow, then fast, off the frame). A dotted trail (dash 1/3, ink 22%) follows the last 2 cells. Remove the node when the exit ends.
- Exiting nodes do not drift and do not connect to the reticle.

**Ambient (after 3.8s):** matrix cores flip on/off at random, about 1.8 flips per second in total. Make this time-based; the reference ties it to frame rate.

## 5. Accessibility and devices

- `prefers-reduced-motion`: render the end state (graphic in the right panel, all UI visible, nodes at home). No ambient drift or blinking. Hover and click may stay but without motion (nodes appear at full size, exits remove instantly). Follow the Accessibility section in `CLAUDE.md` where it says more.
- Touch devices have no hover: disable the reticle and the stack lift; tap-to-drop is optional, off by default.
- The graphic is decorative: `aria-hidden="true"` on the SVG/canvas.

## 6. Open items (not decided yet; build them as variables)

- Reticle colour: ink now, cream is the alternative.
- Keep both hovers, or only the layer lift.
- The spec table values in the hero are invented (`240+` connectors, `6 sec` median answer). Mark them in the Known exceptions list until real numbers exist.

## 7. Self-check before reporting

- Record the hero at 1512 and compare with the reference at the same moments: 1.0s, 2.0s, 3.4s, 4.2s, 5.0s, 7.0s. Use the reference's 0.25× speed and click-to-jump on its timing panel to find each moment.
- Spam-click test: 30 clicks within 3 seconds. The node count never exceeds 48, every exited node is removed, no console errors.
- Report fps at 1512 during 3.0–4.2s (the busiest stretch: matrix, move, nodes and hairlines overlap).
