# How it works: 5-step scroll graphic spec (v2)

Reference: `howitworks-reference.html`. Open it and scroll. The panel top right shows `TOTAL %` and `STEP 0N · X%`. Type a total % in "go %" to jump.

Figma: the graphic is the right panel of `section-how-it-works` (`606:10713`, `step-graphic`, 1138 × 856 at x 374). Take these from Figma, not from the reference:
- the sidebar step list;
- the step title;
- the footer.

**The reference's JavaScript is the source of truth for every number.** It is short and readable: `draw()` is one function with one block per step. Port it; do not re-derive it from this document. This spec covers three things the code alone does not tell you: the structure, the scroll contract, and the decisions Mai made, which must not drift.

Phase: motion is phase 3.

**What changed since v1** (if you already built v1):
- **Step re-timing:** scroll position now passes through `stepMap()` before it drives the motion (section 1).
- **New step 04:** "Ask anything" with two chat boxes (section 4).
- **Step cues:** each step boundary is marked (section 5).
- **Step names:** they now follow Figma.

## 0. Not for production

- **Dev tools:** the `TOTAL / STEP` readout, the "go %" box, the "Step cue" button, the orange progress bar, the "Scroll" hint and `window.__setP`.
- **Left step list in the reference:** a placeholder. Use the sidebar from Figma `606:10713` (`step-list`, 01–05 with ACTIVE / QUEUED).
- **Canvas border:** the 1px border around the canvas.
- **Ink colour:** the reference uses `#1C1C1B`. Use the token `#1E1E1E`.
- **Fonts:** the reference embeds Monark and 42dot Sans as base64. Use the site's own font files.

## 1. Scroll contract

**Scroll**
- The section pins (sticky) for the whole run.
- **Every step = exactly 120vh of scroll.** 5 steps = 600vh, then a **40vh hold** on the final frame.
- `PN = clamp(scrollY_in_section / (1.2 × viewport height), 0, 5)`. This is the scroll position in steps.
  - Step i (0-based) is active while `i ≤ PN < i + 1`.
  - The sidebar and the step cues use `PN`.
- **All motion is scrubbed** (reversible). Nothing runs on a clock.

**Two clocks: `PN` and `p`**
- The motion of steps 1–3, the layer build and the step 5 tilt run on `p = stepMap(PN)`.
- Inside the motion, raw progress is `r_i = clamp((p − i − .08) / .84)` and eased progress is `e_i = easeInOutCubic(r_i)`.
- `stepMap` (Mai's review) gives steps 2 and 3 more of the build, and frees step 4 for the Ask motion:

| Scroll step (`PN`) | Motion it shows (`p`) |
|---|---|
| 01 | `p` 0 → 1, unchanged |
| 02 | `p` 1 → 2.45: old step 2, plus old step 3 up to 45% |
| 03 | `p` 2.45 → 3.73: old step 3 45% to old step 4 73% |
| 04 | `p` 3.73 → 4 in the first 22% (eased). The rest of step 04 is the Ask motion (section 4), which runs on `PN`. |
| 05 | `p` 4 → 5, unchanged |

Use GSAP ScrollTrigger with `scrub`, driving one `PN` value. Compute `p` from it and draw the canvas every frame.

**Sidebar and footer**
- **Sidebar:** the active row follows `PN`. ACTIVE / QUEUED states as in Figma.
- **Footer title:** changes per step. The names are Read sources, Set the rules, Build one layer, Ask anything, Learn from use. Use the headline data-dot reveal (spec in `CLAUDE.md`) when the title changes.

## 2. Space and camera

**Space**
- Canvas 1138 × 856. Plane origin at the canvas centre (569, 428).
- Lattice: dots every 14px, lines every 70px.
- Field: 420 × 420 (half-size C = 210), with 13 × 13 slots on a 28px pitch.
- Sources: 40 nodes (`SCENE.pts`). Of these, 13 are targets (`SCENE.tgt`), and 1 target is restricted (`SCENE.restricted`).

**Camera (`PJ`)**
- One orthographic camera. It tilts only in step 05 and **does not pan in step 04**.
- tau goes 0 → 1 over step 05 and drives three things together:
  - rotation 0 → 45°;
  - zoom 1 → √1.5;
  - elevation 90° → 35.26°.
- Ground depth is multiplied by `zoom × sin(elevation)`, and height is drawn at `zoom × cos(elevation)`. The view pans down 96px over the tilt.
- **Everything in the scene goes through `PJ`.** Screen-space elements:
  - the rulers;
  - the vignette;
  - the step label;
  - the Ask chat boxes, which are placed next to `PJ` points.

## 3. Steps 01, 02, 03 and 05 (what each must read as)

The motion is the v1 motion re-timed by `stepMap` (section 1). Mai's decisions from the earlier review still hold. Read the step names below by scroll step.

| Motion | Reads as | Key decisions from Mai's review |
|---|---|---|
| Map (step 01) | The map builds: the dot lattice ripples out from the centre, 70px lines and crosses follow, rulers grow from the centre, the 40 sources pop in by distance from the centre (back-ease), the field frame draws dashed. | At 0% the canvas is **completely empty**. No source may draw before its own start: a `back()` ease returns a tiny non-zero value at 0, so guard on the raw progress. |
| Rules (step 02, first part) | Targets brighten and get a core; the others dim. 4 corner marks lock onto each target. Graph edges link related sources. Some targets turn orange. | **Corners:** appear at full length 20px out, then slide straight in along the diagonals to 13px. No rotation, no growing arms. They fade in over the first 40% of the slide. **Edges:** run on the 14px lattice as L-routes (leave A vertically to the nearest row, along it to the column nearest B, then into B), dash 2/3, cream 60%; orange when they touch the restricted node. **Orange targets:** the restricted one, plus 3 more picked with a fixed seed: 2 from the lower band (one left, one right) and 1 from the upper half, opposite the restricted one. Outline, core and corners all orange. |
| Wiring (end of step 02 + step 03) | Edges retract. Targets wire into the field. The restricted wire stops at a gate with an orange ×. The field fills, its frame goes solid, an inner lattice ripples out, chain cells ride in on their lanes. | Corners of **all** targets collapse into their boxes, including the restricted one. Wires are cream 30%; the 3 extra orange targets have **orange wires (75%)** so they read as joined to the cell they feed. |
| Layer settles (step 03 + first 22% of step 04) | Wires retract, target cores drain. Every chain cell and every source cell moves on an L-route into its slot in the 13 × 13 layer. | The restricted node loses its highlight: core gone, outline down to 30%. |
| Tilt (step 05) | The camera tilts to isometric. The layer lifts and 3 copies peel off below it, joined by dashed rails. Brackets, ticks and rulers retract. | **Sources stay at their real ground positions** (no radial spread). The tilt must be a true camera move (section 2): no element may lift or drift before the camera has tilted enough to show it. The Ask overlay fades out over the first 12% of step 05, before the tilt shows. |

## 4. Step 04: Ask anything (new)

**Story**
- Figma copy for this step: "Anyone can ask in plain words, and so can your AI agents. strata answers from the current layer and checks the asker's access before it replies."
- In the graphic: cells in the finished layer light up, lines carry them out of the layer, and a chat box on each side shows a question and its answer.
- The layer stays put. There is no camera move.

All timings are in `PN` (scroll), and every phase is scrubbed.

| Step 04 % | What happens |
|---|---|
| 0–22 | The layer settles (end of the build, section 3). |
| 22–40 | **4 cells turn orange**, one after another (`ASK_HIT`): 3 in the left half, 1 in the right. Each gets an orange outline and core, and 4 orange corners slide in from 20px to 12px (1.5px stroke, 4px arms). |
| 40–83 | **Lines run out of the layer.** From each orange cell, a 1px orange line (90%) moves up 7px out of the cell, up into the gap between rows (half a pitch), along that gap to the nearer side of the layer, out to `C + 28`, then on the grid to the layer's centre row. A 3px orange head leads each line. Left cells go left, the right cell goes right, so no line crosses a cell or the layer. |
| 80–84 | At each side's meeting point, a 5px orange square appears, and the line runs on to the chat box (gap 16px). A 5px orange square marks where it lands on the box edge. |
| 83 → end | **Two chat boxes**, left and right, vertically centred on the meeting point. The right box runs 1.2% of a step behind the left. |

**Chat box sequence** (each box, step 04 %, left box timing):
1. **83–86:** the 4 corners slide in from 14px out (cream 80%, 10 × 2px).
2. **85–87:** fill and outline fade in.
3. **86–88:** the eyebrow types on.
4. **87–88:** the question bubble fills.
5. **87.5–91:** the question types on.
6. **91–93:** "ANSWERING" with 1–3 cycling dots, in the eyebrow colour.
7. **93–93.5:** the answer outline appears.
8. **93.5–98.5:** the answer types on.

**Chat box style**: Figma `question-card / Q-03` (`379:200328`), scaled down at Mai's request.

| Part | Style |
|---|---|
| Box | 236 wide, height from content. Fill `#1E1E1E`, 1px stroke cream 15%, padding 13. Corner marks 10 × 2 cream 80% at the 4 corners. |
| Eyebrow | Monark 10px, letter-spacing 2%, uppercase, `#C7AE90`. 10px below it to the question. |
| Question bubble | Right-aligned, width = inner width − 34. Fill cream 8%, padding 8 / 10. 42dot Sans Medium 13 / 17, letter-spacing −3%, cream. |
| Answer | Full inner width, 10px below the question. 1px stroke cream 15%, no fill, padding 8 / 10. 42dot Sans Medium 11.5 / 15, letter-spacing −3%, cream. |

Build the boxes as real DOM over the canvas, not canvas text, so the text stays crisp and selectable. Mark them `aria-hidden` like the canvas, and position each box from the `PJ` meeting point. Typing: reveal characters by scroll progress; do not run a timer.

**Copy** (`CHATS` in the reference):

| | Eyebrow | Question | Answer |
|---|---|---|---|
| Left | Q-03 / Ask your business | Which accounts renew this quarter, and which ones look at risk? | 14 accounts renew before the end of March. Three of them have falling usage and an open support case, so start there. |
| Right | Q-07 / Ask your fleet | Which aircraft need a check before the summer schedule? | Two aircraft are due in May. One has a part on back order, so book its hangar slot this week. |

- The left box is Figma's copy, verbatim. Its 3 orange cells match "Three of them".
- The right box is a placeholder that Claude wrote. "Two aircraft", "May" and "back order" are **invented**, so keep this copy in a content file Mai can replace.

## 5. Step cues (new)

These cues make each step boundary readable while scrolling.

**Bracket pulse**
- At the start of steps 02–05, the field's 4 corner brackets close in by 7px and open again over the first 7% of the step.
- They draw at cream 90% during the pulse.

**Step label**
- Above the field's top-left corner, 8px up: "01  READ SOURCES" … "05  LEARN FROM USE".
- Mono 11px, cream 60%.
- It types on over the first 6% of each step and fades out with the field brackets in step 05.

Keep both behind one flag, **on** (open item, section 8). In production, use Monark for the label.

## 6. Joining it to The solution (needs Mai before you build the join)

The solution handoff (`reference/solution/`) builds the **same map** as an entrance animation after the What we do break-up. This graphic's step 01 builds the map again. The two do not match yet:

| | Solution reference | This reference |
|---|---|---|
| Node positions | Measured from the Figma image | `SCENE.pts`. Same nodes, offset by (377, 11): x matches the 374px sidebar plus 3px, y is 11px off |
| Ground | 70px grid, crosses, coordinate labels, frame with brackets | 14px dot lattice, 70px lines, crosses, rulers on 4 sides, dashed field frame |
| Ink | `#1E1E1E` | `#1C1C1B` |

**Proposed join (confirm with Mai):**
- The solution entrance **is** step 01. It plays once, after the break-up.
- Scrolling then continues straight into step 02 of this graphic, from the end state of step 01.
- That needs one set of node positions (use `SCENE.pts`) and one ground style.

Until Mai confirms, build the two as separate sections behind a flag. Do not invent the join.

## 7. Accessibility and devices

- **`prefers-reduced-motion`:** no scrub. Show each step's end state when its sidebar row is active, and switch steps with no motion. For step 04, that is both chat boxes with full text.
- **Graphic:** the canvas and the chat boxes are decorative, `aria-hidden="true"`. The step list and titles stay real text.
- **Mobile:** designs are coming. Do not build mobile yet.

## 8. Open items (variables; list them in your report)

- The join with The solution (section 6).
- **Step cues:** bracket pulse and step label, behind one flag, on. Mai may drop the label because the footer already names the step.
- **Right chat box copy** (invented numbers).
- **Vignette:** a radial darkening at the canvas edge. It is in the reference but not in Figma. Keep it behind a flag, on.
- **Extra orange targets in step 02:** the count (3) and the seed.
- **Ask cells** (`ASK_HIT`) and the 83% box start.
- **Step length** (120vh) and **end hold** (40vh).

## 9. Self-check before reporting

**Screenshots**
- At 1512, screenshot your build and the reference at the same scroll position (the readout's `STEP 0N · X%`).
- Use these frames: 01 · 0%, 01 · 60%, 02 · 30%, 02 · 79%, 03 · 20%, 03 · 44%, 03 · 77%, **04 · 30%, 04 · 70%, 04 · 85%, 04 · 90%, 04 · 100%**, 05 · 7%, 05 · 50%, 05 · 100%.
- The 04 frames are new. For the others, compare against the reference, not v1: re-timing moved what each one shows.

**Scrubbing**
- Scroll each step boundary up and down. Nothing jumps, and everything reverses, including the typing.

**Performance**
- Report fps during step 04 (most moving cells and the chat boxes) and step 05 (the tilt), at 1512 and 2560.
