# What we do → The solution: transition + solution entrance spec

Reference: `solution-reveal-reference.html`. Open it in a browser and scroll. It opens on the chosen option. Buttons 1 and 3 are the rejected options, kept only for comparison: **build option 2 only.**
Figma: fileKey `bGMjOug1bNT9MqdGCYwUnM`, frame `606:10934`.
- What we do = `606:10481` (`section-problem`).
- The solution = `606:10713` (`section-how-it-works`, step 01 "Map context").

Phase: motion is phase 3. Build both sections static first and pass their Playwright checks.

## 0. What the reference is and is not

- **What we do (the cover):** drawn on a canvas from Figma screenshots. Not for production. In the real build it is the real DOM section.
- **The solution:** rebuilt in code from Figma (sizes, colours, fonts, text). The map graphic in Figma is a flat image (`image 207`). The reference redraws it as vectors, with node positions measured from that image (the `NODES` array in the reference). Use those positions, or ask Mai for a vector version of the map in Figma.
- **Demo controls:** the controls and the "scroll / reveal / solution" readout are dev tools. Do not ship them.
- **Design units:** all numbers are in 1512 × 982 design px. Scale with the layout at 1280 / 1440 / 1920 / 2560.

## 1. Scroll plan

| Scroll (design px) | What happens |
|---|---|
| 0 → section height − viewport height (1410 at 982) | What we do scrolls normally. The left column (`problem-left [sticky]`) stays put; the 4 spec cards scroll. |
| pin → pin + 1100 | Both sections pin. The solution sits directly under What we do, at the same position. What we do breaks up into pixels (section 2) and the solution shows through the holes. |
| reveal hits 100% | The last pixel clears. The solution entrance starts (section 3), on a clock, not on scroll. |
| + 900 | Hold, then the page continues. |

Scrolling back up refills the holes (the break-up is scrubbed). If the reveal drops below 90%, reset the solution to empty, so it plays again on the next full reveal.

Use GSAP ScrollTrigger for the pin and the scrubbed break-up. Lenis is fine around it.

## 2. The break-up (C · blocks → pixels + orange beat)

**Grid**
- 44 columns × 29 rows of square pixels, 1512 / 44 = **34.36px** each. The grid is anchored to the bottom edge, so the top row is partly off screen.

**When each pixel clears**
- Each pixel has a threshold `th`. It is cut out once reveal progress `p ≥ th`.
- `th = (1 − (row + .5) / rows) × .40` (bottom first) `+ big × .32` (clusters) `+ mid × .16` (crumbly edges) `+ random × .12`.
  - `big`: smooth value noise, cell size 8 pixels, sampled at the centre of the pixel's 4 × 4 group. Whole blocks share a base time.
  - `mid`: smooth value noise, cell size 2 pixels.
  - Seeds: big 31, mid 41, random 3. Park–Miller RNG, `seed = seed × 16807 mod 2³¹−1`. Copy `noiseField()` and `rng()` from the reference so it matches exactly.
- Normalise all thresholds to .03–.97: first hole at 3%, last at 97%.

**Orange beat**
- When `th − .022 ≤ p < th`, the pixel shows as an orange square (`#E2572B`) inset 1px on cream, then clears.

**Suggested build**
- The cover is DOM. Cut the holes with `clip-path: path(evenodd …)` made of the pixels still standing. Rebuild the path only when the set of cleared pixels changes.
- Draw the orange-beat squares on a canvas laid over the cover.
- If this is not smooth at 1512 and 2560, say so and propose another method (for example WebGL) before you switch.

## 3. The solution entrance (option 2: after the reveal)

**Basics**
- While the pixels clear, only the solution's dark background (`#1E1E1E`) shows through the holes. All of its content starts hidden.
- t = 0 when the last pixel clears. Times in seconds.
- "d" = distance in px from the map origin (+000, +000) at **(943, 428)**. Pieces closer to it start first, so the map ripples out from the centre.
- Eases: power3.out unless noted. Colours: cream `#E8E6E0` at the alphas given.

### Map (right panel, x 374–1512, y 0–856)

| Start | Duration | Piece | Detail |
|---|---|---|---|
| .02 + d × .0007 | .35 | Grid lines | Every 70px from (383, 78). Drawn as 70px pieces, each growing away from the origin. Minor lines cream 5%, main axes x = 943 / y = 428 cream 14%, the two diagonals through the frame corners cream 7%. |
| same | .35 | Panel rules | Sidebar edge x = 373.5 (full height) and footer rule y = 856.5. Cream 20%, in 70px pieces like the grid. |
| .10 + d × .0007 | .25 | Lattice crosses | At every grid intersection, grow from a point to 3px arms. Cream 25%. |
| .05 + d × .0005 | .20 | Ruler ticks | Every 14px along the top edge and the left edge (x = 374). 7px long on grid lines, 4px otherwise. Cream 25%. |
| .45 + d × .0005 | .30 | Coordinates | −420 … +420 along the top (y 16), −280 … +280 down the left (x 386). Type on, mono 12, cream 22%. |
| .55 + d × .0004 | .30 | Frame | Dashed rectangle (733.5, 218.5) → (1166.5, 650.5), dash 2/3, cream 20%, each edge in 6 pieces. |
| .85 | — | Frame brackets | 10px corner brackets, cream 70%, switch on. |
| 1.0 + d × .0008 + j × .3 | .50 | Nodes | 40 nodes, j = a fixed random 0–1 per node. Each grows from a 2px solid dot to a 14px hollow square, same as the hero nodes: fill opacity 1 − k, outline opacity min(1, 3k). Bright nodes cream 70%, dim nodes 35%. |
| node start + .45 | .35 | Node labels | 9 named sources (SAP / HR, ROSTERS, SAP / FI, EMAIL, OPS LOG, ERP, SHAREPOINT, PDF / 2.1K, CRM). Type on, mono 12, cream 45%, 15px from the node centre. Labels on the left type in from their right end. |
| 1.9 + i × .12 | .90, power3.inOut | Links | From each named source to the frame, dotted (dash 1/3), cream 30%. Route: a source above or below the frame goes straight in. A source beside it first steps 14px toward the frame's middle, so it never runs through its own label, then runs along the grid to the frame. A 3px head travels the route: cream while moving, orange once it arrives. |
| 1.0 | — | Counters | OBJECTS and LINKED, bottom right (right edge 1472; y 800 and 820), mono 12, cream 45%. OBJECTS = 40 × nodes shown ÷ all nodes. LINKED = 4 × links arrived. |

### Sidebar (x 20–353)

| Start | Duration | Piece | Detail |
|---|---|---|---|
| .05 | — | Label square | The 5px orange square switches on. |
| .10 | .30 | Label text | "THE SOLUTION" types on. |
| .25 + i × .08 | .48 per line | Paragraph | Body A pixel cursor (spec in `CLAUDE.md`), **cream squares**. 5 lines as in Figma. |
| .50 / .80 | .40 | Dividers | Draw from the left (y 209 and 413), cream 20%. |
| .60 + i × .06 | .30 | Readout labels | Type on. |
| .65 + i × .08 | 1.1 | Readout numbers | Count up from 0: 214, 38,902, 1.2M (counts 0.0M → 1.2M), 1,204. |
| .90 + i × .06 | .35 | Step rows | 01–05 reveal left to right (clip). |
| .90 | — | Chart brackets | Corner brackets switch on. |
| 1.0 | .35 / .50 | Chart frame | Title "Entities mapped, live" types on (.35). Grid lines and baseline draw (.50). |
| 1.1 | — | START | Label types on. |
| 1.2 + i × .018 | .40 | Chart stems | 49 stems grow up from the baseline, left to right. Stem cream 10%, 2px top dot cream 55%. Heights from Figma `hud-chart`. |
| 2.1 | .40 | NOW stem | Orange "now" stem grows; the NOW label types on. |

### Footer

| Start | Duration | Piece | Detail |
|---|---|---|---|
| 1.3 + i × .08 | .48 | Status lines | Body A cursor, cream squares. "Reading…" is kraft. |
| 1.4 | — | MAP CONTEXT | Headline data-dot reveal (spec in `CLAUDE.md`), **orange dots with an ink backing** on the dark background. |

### Live loop (after the entrance)

Starts at 2.0 and runs while the section is on screen.
- **ACTIVE dot** (step 01): blinks, 600ms on / 600ms at 15%.
- **NOW stem head:** blinks every 500ms.
- **"Reading":** dots cycle `.` `..` `...`, 400ms each.

## 4. Accessibility and devices

- **`prefers-reduced-motion`:** no break-up and no pin scrub. What we do ends; the solution shows its end state. No live loop.
- **Decorative graphics:** the map canvas and the chart are `aria-hidden="true"`. Text stays real text in the DOM.
- **Mobile:** designs are coming. Do not build mobile motion yet.

## 5. Open items (build as variables, list them in the report)

- **Links and OBJECTS / LINKED counters** are not in the Figma design yet. Mai added them in the prototype. Build them behind a flag, on by default.
- **Map label font:** the Figma map is an image, so its label font is unknown. The reference uses a system monospace. Ask before choosing.
- **Invented numbers** (214, 38,902, 1.2M, 1,204, 96%, PDF / 2.1K): add them to the Known exceptions list.
- **Reveal length** (1100) and **hold** (900) are first guesses. Keep them as variables.

## 6. Self-check before reporting

- At 1512, record the transition and compare with the reference at 30%, 60% and 90% reveal, and at 0.5s, 1.5s, 2.5s and 4s after the reveal. Use the reference's readout (top right) to find each moment.
- Scroll back up from the end to 80% reveal, then down again. The holes refill, the solution resets, and the entrance plays again.
- Report fps during the reveal at 1512 and 2560.
