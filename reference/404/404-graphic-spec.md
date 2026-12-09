# 404: full-screen graphic motion spec

**Files to read:**
- this spec;
- `reference/404-graphic.js` (164 lines). It is the source of truth for every number. Port it; do not re-derive it.

**To watch it:** open `reference/404-graphic-reference.html`. It fills the window; Slow ×4 helps.

**Still:** `404-still.png` (1512 × 982 @2x) is the settled look. Use it as the static fallback and the OG image if wanted.

**Phase:** motion is phase 3.

## 0. Not for production

- **Dev controls:** the Replay and Slow ×4 buttons, `SLOWK`, and `window.__t`.
- **Copy and UI:** the 404 page's copy and buttons are not part of this graphic. Lay them over it from Figma when that design exists.

## 1. What it is

The hero's field (iso grid, lattice marks, nodes on the grid), with no layer stack. The slot where the layer should be is empty. It is drawn in **cream `#E8E6E0` on ink `#1E1E1E`** and fills the viewport. It reuses the hero's geometry: `G` 57.735 (100px diamonds), the slot = the hero's plane size `L` 266, and the origin at the viewport centre.

**The error is shown by three things only:**
1. **Empty slot:**
   - a dashed outline (3/4, 70%) that grows out of its 4 corners, as the hero planes do;
   - solid 22px corner marks (1.5px);
   - **no grid inside it.** The grid is clipped out of the slot (even-odd clip), so it reads as a hole. The lattice marks skip it, and the main axes stop at its edge.
2. **Scan that finds nothing:**
   - a level line runs **down the slot, then back up, then down**, without a pause, 2.2s per leg (power3 in-out);
   - it is clipped to the diamond, so its length follows the slot's width at that height;
   - it has 4px heads on the slot's edges and a short fading wake (4 lines, 5px apart);
   - it starts once the build-in is done.
3. **Lost nodes:** about 1 in 7 nodes (seeded) carry an × inside and a dashed 20px ring. They move like the others.

**Mai cut these;** do not bring them back:
- the "404 / layer not found" tag;
- connection routes that break off with an ×;
- band slips (out of register);
- nodes travelling in on load.

## 2. Timing

**Build-in:** it runs **1.5× faster** than written. The code writes the timings at 1× and reads them on `ti = t × K` (`K = 1.5`). There is **one steady clock**: nothing changes speed mid-way.

| Written at 1× (s) | Real (s) | What |
|---|---|---|
| 0.1 → about 2.5 | 0.07 → 1.7 | The grid ripples open from the centre (each line grows outward, outer lines later). |
| 0.5 + 0.055 × ring | /1.5 | Lattice marks pop in by distance. |
| 0.2 → 1.7 | 0.13 → 1.13 | The main axes run out from the slot's edges. |
| 0.8 → 1.5 | 0.53 → 1.0 | The slot outline grows from its corners. |
| 1.2 → 1.6 | 0.8 → 1.07 | The corner marks draw. |
| 1.7 → 3.1 | 1.13 → 2.07 | Nodes appear: **in place only**, each growing from its grid dot over 0.5 written (0.33s real). There is no travel in and no trail. |
| from 2.2 | from 1.47 | The scan starts. |

**Ambient:**
- Once a node has appeared, it steps 1 grid cell at a time: 700ms, power3 in-out, then a 0.9–3.5s wait.
- It stays within 2 cells of home and never steps into or next to the slot (1.2 cells of margin).
- This is the hero's ambient loop.

**Background lines** (Mai's reference, keep them quiet):

| Element | Opacity |
|---|---|
| Grid | 6% |
| Lattice marks | 30% |
| Main axes | 16% |

## 3. Build notes

- **Rendering:** one `<canvas>`, full viewport, DPR capped at 2, `aria-hidden="true"`. On resize, refit and re-place the nodes (seeded, so they keep the same layout per size).
- **Node count:** 46 nodes maximum, placed on lattice points that are on screen and at least 2.3 cells apart.
- **`prefers-reduced-motion`:** draw one still frame (the settled field, no scan). This matches `404-still.png`.
- **Performance:** pause the loop when the tab is hidden.
- **Page copy:** keep the copy readable over the graphic. If it sits over the slot, ask Mai.

## 4. Open items (variables; list them in your report)

- **Build-in speed:** `K` = 1.5.
- **Scan:** leg 2.2s.
- **Background opacities:** `GRID_A`, `MARK_A`, `AXIS_A`.
- **Lost nodes:** share (0.14), node count (46).

## 5. Self-check (keep it light)

- **Screenshots:** two at 1512 × 982, next to the reference: one at 1s (mid build-in), one at about 4s (settled, scan mid-slot).
- **Mobile:** one screenshot at 393 wide.
- **Motion checks:** confirm no node changes speed mid-move, and the scan never pauses at the ends.
