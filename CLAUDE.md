# strata: landing page (portfolio concept)

strata is an invented brand for a data intelligence layer: multi-industry, with aviation as the lead industry. This is a one-page site for an Awwwards submission. There are no subpages. Links that would open a subpage (Learn more, nav links) stay as `#` anchors or open the demo form.

## Working with the user
- Reply in Vietnamese. Code, file names, page copy and this file stay in English.
- The user is a designer without a dev background. Explain in plain words and name things the way Figma and the page do ("What we do", "The solution", "Four products, one layer"), not with internal names. They judge the result by looking at the live page next to Figma.
- Feedback that applies beyond one spot gets applied everywhere at once and added to the Build checklist. The same corrections came back several times because only the one spot was fixed.
- Show the user every change to this file before saving it or committing it. Ask before installing a package (approved so far: gsap, lenis, Playwright).
- Mobile and tablet frames come from the user. Do not build them until they arrive.
- The user often sends extra feedback while work is running. Answer each message; a small correction is made on the spot.
- Preview: `npm run dev`, then http://localhost:4321/ (Ctrl+Shift+R after a change that does not hot-reload). The Claude desktop app starts the same server from `.claude/launch.json` (`strata-dev`).

## Source of truth: Figma
- File: `MeshX-Redesign`, fileKey `bGMjOug1bNT9MqdGCYwUnM`
- Desktop page frame: **`530:74386` "strata — Home (concept)"**, 1512 wide, inside section `378:20281`
- Read the design with the Figma MCP (`get_design_context` / `get_screenshot`) one section at a time. A full-page call is too heavy.
- Mobile comes later. Build desktop first, but keep the layout fluid (flex/grid, no absolute positioning) so mobile is a breakpoint and not a rewrite.

### Sections (top to bottom, inside 530:74386)
| Node | Layer name | Notes |
|---|---|---|
| 530:74387 | hero | wordmark "strata", spec table with dotted leaders, small radial chart, big hero graphic |
| 530:77500 | section-airport | airport spec table (dotted leaders) |
| 530:77533 | section-problem | "What we do": claim + 4-row answer-time table + 4 cards (Deployment / Build / Connect / Trust) |
| 530:79065 | section-how-it-works | 5-step scroll story (step 01 shown here) |
| 530:79287 | section-products-industries | products accordion + layered graphic, then 4 sticky industry cards |
| 530:79852 | section-case-studies | Velora case study, "By role" team cards carousel, team/people grid |
| 530:81409 | section-faq | 8-question accordion |
| 530:81464 | section-footer | CTA + nav + contact + legal |

### State frames (siblings of 530:74386 inside section 378:20281)
- `378:85854`, `378:91807`, `378:133026`, `378:141057`: How it works steps 02–05
- `540:77931`, `540:87452`, `540:87834`: products accordion with tab 02 / 03 / 04 open
- `551:120352` section-faq, `551:119526` section-use-cases: extra states for those sections. Open them to see what changes.

## Design rules (do not drift from these)
- **Color tokens** come from the Figma variable collection `meshX / color`. Base values:
  ink `#1E1E1E`, cream `#E8E6E0` (page bg), orange `#E2572B`, kraft `#C7AE90`, sage `#9C9F86`, steel `#A9B0B4`, ink/20 `#C0BEB9`. Alpha variants (ink/a60, cream/a80 …) live in Figma. Read them from there and turn each one into a CSS variable.
- Tokens are for UI only (text, backgrounds, lines). Graphics are SVG assets with their own colors.
- **Fonts:** `MonarkRegular` (display headlines + small uppercase taglines/labels) and `42dot Sans` (body, UI). Font files go in the repo. Ask the user for them if they are missing.
- **Text styles:** every text node in Figma uses a local text style. Turn each style into one CSS class/token with the same name and never set font values by hand. Text color is not part of the style; it comes from the color tokens.
  - `display/140 · 100 · 90 · 80 · 64 · 56 · 48 · 36 · 30`: Monark, LH 90%, LS -2%, uppercase (headlines, big numbers)
  - `button/28 · 16 · 14`: Monark, LS -2%, uppercase (CTA labels, accordion titles). 28 = LH 90%, 16/14 = LH 100%
  - `mono/16 · 14 · 12`: Monark, LH 100%, LS 2%, uppercase (taglines, section labels, spec tables, nav)
  - `chart/12` (lowercase, LS 0) and `chart/10` (uppercase, LS 0): chart ticks
  - `body/32 · 28 · 24 · 20 · 18-medium · 16-medium`: 42dot Sans Medium, LS -5%. 32/28/24 = LH 110%, the rest LH 116%
  - `body/18`: 42dot Sans Regular, LH 116%, LS -5%. `body/16`: 42dot Sans Regular, LH 110%, LS -5%
- Monark at 12 / 14 / 16px used as a tagline gets **line-height 100%**. All line heights are in %, never px.
- Lines and strokes are 1px. Corner brackets are 2px. No fractional pixel values.
- Page side padding is 20px. Sections mostly use 120px top/bottom padding (check each section).
- Spec tables use **dotted leaders** between label and value: a 1px line, dash 1 / gap 3, ink token.
- Chart text 12–14px.

## Assets
The user exports every graphic from Figma and drops it in the repo (suggested folder: `/public/graphics`). Use those files as given. Do not redraw graphics in code unless asked. Graphics include:
- hero big + hero small
- 4 problem cards
- 5 how-it-works step graphics + 5 mini charts
- products layered graphic, 4 states
- 5 team card icons
- industry images

## Build plan (phases, in order)
1. **Skeleton.** Static desktop page with every section, real copy from Figma, tokens, fonts, assets in place. No motion. Get layout and type right against Figma screenshots first.
2. **Interactions.** Products accordion (one open at a time, switches the graphic state), FAQ accordion, team carousel prev/next, hover states, CTA buttons.
3. **Animation.** Scroll and state motion (notes below).
4. **Functional states.** Request-demo form overlay (idle / filling / error / sending / success), preloader, 404, cookie banner, `prefers-reduced-motion` fallback, OG image + favicon.

Default stack if the user names none: Next.js (or Astro) + CSS variables + GSAP/ScrollTrigger + Lenis smooth scroll. Confirm with the user before installing.

## Motion notes (for phase 3)
- Motion should feel built and drawn: lines draw in, elements move or grow into place. **Avoid plain opacity fades** as the main effect.
- **Products layered graphic (4 layers):** the active tab shows its layer with full detail. Layers above it show an empty plane at about 18% opacity. Layers below it keep their content at about 30% opacity with a solid outline. The box's vertical edges are solid from the base up to the active layer and faint above it. When the tab changes, the solid edge line grows up or down to the new layer, and the newly active layer's details draw in.
- **How it works:** 5 steps scroll-pinned. The isometric field tilts and boxes snap onto lattice dots. The step list on the side updates Done / Active / Queued, and the readout numbers count up.
- **Industries:** 4 cards stick with stacked top offsets (0 / 30 / 60 / 90px: the first card sits flush at the top of the screen, the 30px step comes from the layer names), and every card must be fully visible when it is pinned.
- **Spec-table leaders and dividers:** can draw in left to right on enter.
- **Hero reveal (done):** the airport section waits pinned under the hero and the hero scrolls away like a curtain. The page length stays hero + airport.
- **Case studies menu (done):** the menu is sticky; the line under the open case fills left to right in 20 seconds, then the next case with content opens.

## Copy rules
Copy on the page is final unless the user changes it. If you must write new text: plain, specific, active voice. No em dashes, no adverbs, no "not X but Y" lines, no punchy pull-quote headlines. Every number on the page is invented for the concept. Keep the numbers consistent with each other.

## Decisions and feedback so far
Things the user decided or asked for in the first sessions (2026-12-05 and 2026-12-06). The rules that repeat are also in the Build checklist.
- Astro was chosen over Next.js. GSAP was chosen for motion ("smooth and right for the animation I want"). The user wants the finish of Awwwards SOTD sites (unitedcarriers.com was the reference), which led to Lenis and the one-scale rem setup.
- Same Figma font size means same live size, page-wide. The live size does not have to equal the Figma px; the user clarified this twice.
- Nothing may feel tighter than Figma. The hero left column and the left panel of "What we do" were both called cramped and overwhelming until the whitespace matched Figma.
- The 12-column grid (margin 20, gutter 20) is the user's Figma setup. Whatever Figma snaps to a grid line sits on it live.
- Smooth scroll stays light. It was raised once ("I see nothing") and then eased a little; `LERP = 0.085` is the accepted feel.
- Hero: always exactly 100svh with everything visible at every screen size; the body is 2 lines; the small chart and the spec table are 1.1x the page scale.
- What we do: the tagline is `mono/14` like every other tagline. The left frame (body, table, headline) is one screen tall and sticky while the 4 cards slide in on the right. The 4-row table there writes its " days" unit in `display/48`.
- Airport and industries: use the exported photo only. Ignore the graphics drawn over the photos in Figma.
- The 4 What we do cards, Four products one layer, and use cases: the graphic is an image in Figma, so each is an `<img>` of the SVG export in `public/graphics`.
- How it works ("the solution"): the scroll scene comes from the user's Claude chat demo, kept in `reference/howitworks-scroll-demo.html` and ported into `src/scripts/how-it-works.ts` (`@ts-nocheck`). The canvas fills its frame; two black side bands were rejected as a bug.
- Industries: the first card sticks flush to the top with no padding, every card is fully visible while pinned, the section was cut 10% shorter, and the last card must not overlap the case study image.
- Case studies: the menu, summary, photo, headline, KPIs, table and charts change with the case that is open. The content lives in `src/data/cases.ts` and the chart data in `src/data/case-charts.ts`; only case 01 (Velora) has content.
- Footer: laid out on the grid after "the footer is off" feedback.
- Hero intro, in the user's order: preload; the picture opens full screen with all 3 tiers; it moves to the right column; the rules draw top to bottom and left to right; logo, nav, headline, body, chart, table and CTA appear in sequence; text effects follow `reference/strata-text-animation-reference.html` (headline: data-dot reveal, body: pixel cursor A); then slow data dots move on the picture for as long as the page is open. How it is built is in the Stack section.
- 2026-12-06 requests: the use-case cards take their own color on hover (Figma 551:119526); the section under the hero is revealed as the hero scrolls away (the user said "sticky bottom"; built as the airport pinned to the top of the screen under the hero); the case study menu is sticky and its line fills for 20 seconds per case before the next case opens; the What we do body text is 520px wide (5 lines) as in Figma.

## Open items (ask before inventing)
- FAQ answers and the FAQ open-state design
- Case studies 02–04 content and chart data: add `content` to the entry in `src/data/cases.ts` and the chart data in `case-charts.ts` under the same id. Until then the menu item is greyed out and the 20 s auto-play skips it
- Final team photos (placeholders now)
- Footer photo: the user's `footer-image.png` sits in the project root and is not wired; the page still uses `public/images/placeholder-footer.svg`
- Request-demo form fields
- Mobile and tablet designs (coming from the user)
- Hover states: only the use-case cards follow Figma (551:119526); the rest are not audited yet, and none are invented beyond the global focus ring
- Use-case hover icons: Figma shows ink icons on hover. The page turns the cream SVG exports to ink with a CSS filter (`brightness(0) invert(0.118)`), so the 5 small dots of the Finance icon have no brown tone. Swap in exported hover SVGs when the user sends them
- Monark web-embedding license is unchecked


## Stack (decided 2026-12-05)
- Astro 7 (static, one page) + TypeScript. No UI framework. Interactions and motion are vanilla TS.
- Motion: GSAP (ScrollTrigger, plus DrawSVG / SplitText / Flip when needed) and Lenis smooth scroll wired to ScrollTrigger.
- Smooth scroll: `src/scripts/smooth-scroll.ts` (Lenis, loaded from `Base.astro`). The native scrollbar and scroll position stay, so sticky sections and scripts that read `scroll` keep working. The feel is one number, `LERP` (0.085 now; lower = longer glide, 0.1 is the Lenis default). It is off under `prefers-reduced-motion` and the instance is `window.lenis`. When ScrollTrigger is added, call `ScrollTrigger.update` from `lenis.on('scroll', ...)`.
- Hero intro (phase 3, hero only): `src/scripts/hero-intro.ts` builds one GSAP timeline (preload line, picture opens full screen, moves to the right column, rules draw, then logo, nav, headline, body, chart, table, CTA). Text effects are in `src/scripts/text-fx.ts` (headline data-dot reveal, body pixel cursor, ported from `strata-text-animation-reference.html`; they are functions of time, so the timeline drives and scrubs them). After the intro, `src/scripts/ambient-dots.ts` runs slow data dots on the picture's lattice, drawn on a canvas between the two layers of the hero graphic (`hero-graphic-bg.svg`, `hero-graphic-tiers.svg`, derived from `hero-graphic.svg` by `scripts/split-hero-svg.mjs` because the export has no ids). `<html>` gets `.is-intro` before first paint (`Base.astro`): it holds every part in its start state (see the end of `Hero.astro`, written as `:global(.is-intro) ...`) and locks scroll while keeping the scrollbar, so the rem scale does not jump when it ends. No `.is-intro` with reduced motion. Dot and cursor color is `--hero-dot`, the mask behind the headline dots is `--hero-mask`. In `astro dev`, `window.__heroIntro` (the timeline) and `window.__gsap` let a test page pause and seek the intro, or tick GSAP by hand when the browser pane does not run animation frames.
- Hero reveal (`index.astro`): the hero and the airport sit in `.reveal`. `.reveal__under` is pulled up under the hero by `-100svh`, the airport is `position: sticky; top: 0` inside it, and `.reveal__hold` (100svh) is the extra scroll the airport stays pinned for. The page length is hero + airport, as before. It relies on the hero being exactly `100svh`. Reduced motion turns the pinning off.
- Case studies menu: the content of each case is in `src/data/cases.ts` (a case without `content` is greyed out and skipped); chart data stays in `case-charts.ts` under the same id. `src/scripts/case-autoplay.ts` fills the line under the open case (`.cases__bar`, Web Animations, `CASE_DURATION` = 20 s), then opens the next case with content (with one case it starts again on the same one). It runs only while the menu is on screen, and stops while the pointer is over the menu, while a menu button has keyboard focus and while the tab is hidden. A click on a case opens it and restarts its line. The menu (`.cases__list`) is sticky inside `.cases__menu`, which ends where the summary starts, so it never overlaps the summary. With reduced motion the line keeps its Figma length (17.2rem) and nothing switches by itself.
- 12-column grid (from Figma): margin 20px, gutter 20px, columns stretch. At 1512 a column is 104.33px: column N starts at `20 + (N-1) * 124.33` and ends at `N * 124.33`. Margin and gutter are fixed px (`--grid-margin`, `--grid-gutter` in `tokens.css`); everything else scales with rem. Anything Figma snaps to a grid line must sit on that line at every width, so it is built from the grid and not from design-pixel fractions or fixed rem:
  - Row of 12 tracks: `grid-template-columns: repeat(12, minmax(0, 1fr))`, `column-gap: var(--grid-gutter)`, `padding-inline: var(--grid-margin)`, then `grid-column: 7 / span 6` (what we do, FAQ).
  - A split at a column end in a full-width box uses `--grid-col` (one column, measured against that box): hero `calc(var(--grid-margin) + 5 * var(--grid-col) + 4 * var(--grid-gutter))`; footer, how it works and case studies add the 1px hairline that sits at the start of the gutter (`+ 1px`). Content right of a hairline starts at `var(--grid-gutter) - 1px`.
  - `--grid-col` holds a `%`, so use it only where the box is the full-width one (track lists, widths, margins and paddings of a child of a full-width box), never in `left` or in a nested box.
  - Halves (products, industries) are 50/50 inside the 20px padding: the split is the middle of the gutter between columns 6 and 7. Three use-case cards are thirds of the page width.
  - Things that are not on the grid in Figma (inner paddings, the footer nav, the airport spec table) stay in rem.
  - Dev check: press `G` to overlay the grid (only in `astro dev`). To check alignment, compare each edge with `20 + N * col + (N-1) * 20`.
- Tokens: `src/styles/tokens.css` (from Figma `meshX / color`, 18 variables). Fonts: `src/styles/fonts.css`, files in `public/fonts`.
- Fonts: MonarkRegular (license for web embedding not yet checked) and 42dot Sans variable (OFL). TTF for now, convert to subset WOFF2 before launch.
- Scale: root font-size is `min(calc(var(--vw, 1vw) * 100 / 151.2), calc(100svh / 92))` (`tokens.css`), so **1rem = 10 Figma px at the 1512 frame** and the whole page scales with the page width. Write every size that scales as rem (80px is `8rem`, 374px is `37.4rem`). `--vw` is 1% of the usable width (scrollbar excluded), set by the inline script in `Base.astro` before first paint and kept in sync with a ResizeObserver. The `100svh / 92` cap only matters on a wide, short window: the hero, how it works, the sticky left panel of what we do and the stacked industry cards are about one screen tall (up to 910 Figma px), so the scale never exceeds 10 * (screen height / 920); they always fit and keep some air. Lower the 92 for more air, raise it for bigger text on wide, short windows. Fixed sizes stay px: 1px lines, 2px corner brackets, the 20px page padding. Tablet and mobile: re-base the root size in a media query, e.g. `calc(var(--vw, 1vw) * 100 / 99.1)` for a 991px frame. Below the desktop breakpoint, no tablet frame exists yet, so the page keeps scaling.
- Text styles: `src/styles/typography.css`. One class per style, same name with `/` written as `-` (`display/80` is `.display-80`, `body/18-medium` is `.body-18-medium`, `mono/14` is `.mono-14`). Put the class in the markup, on the element or on a parent whose children share the style. Components never declare `font-family`, `font-size`, `font-weight`, `line-height`, `letter-spacing` or `text-transform`.
  - Size is `calc(N * var(--ts, .1rem))`, which is N / 10 rem.
  - **One scale for the whole page.** Two texts that share a font size in Figma must share it on the live page, in every section and at every screen size (the live size itself does not have to equal the Figma px). So no section gets its own scale (hero and how it works use rem like the rest) and no section gets its own floor on small text. Check it by dividing each text's computed size by N from its class: the result must be the same number everywhere. The only exception is the hero spec table and chart, which are 1.1x on request.
  - No floor on small text; the page scales as one. Rows and cells that hold small text use `min-height`, not `height`.
  - Spec-table leaders are sized in `em` of the row text (box 12/14 em high, line 8/14 em from its top; how it works and industries use 1em and 10/14 em), so the dotted line stays on the baseline at any text size.
- Graphics: SVG exports must keep named groups/ids (layers, edges, boxes) so GSAP can animate them.

## Build checklist

These rules exist because the same corrections came back more than once: type sizes that drift between sections, panels that do not fit or overlap at other window sizes, spacing that feels tighter than Figma, graphics that do not fill their frame, and edges that drift off the grid. Every line can be checked with a number or a screenshot. Check them before you tell the user a section is done.

**Viewports**
- Per section: 1512×920 (design size), 1280×720, 1920×950.
- Full pass, at the end of a phase or before a whole-page review: add 1440×790 and 2560×1300.
- 1024 waits for the mobile/tablet designs.
- Wait at least 800 ms after each resize.

### Grid & layout
- Nothing is cut off, overflows or overlaps another box at any checked viewport.
- A panel that is one screen tall in Figma (hero, how it works, sticky "what we do", stacked industry cards) is at most `100svh` high and has `scrollHeight <= clientHeight` at every checked viewport.
- Check sticky panels while they are pinned: all content is visible and the offsets match Figma.
- The last pinned block ends clear of the next section. At the end of the scroll, no card, image or text overlaps what follows it.
- Anything Figma snaps to a grid line is built from the 12-column grid. At 1512 and at one wider width, its edge is within 0.6px of `20 + N * col + (N-1) * 20` (press `G` for the overlay, or measure).
- A box that spans grid columns has no fixed rem width. No empty band appears beside a graphic, chart or table at 1920 and 2560.
- A graphic or canvas fills its Figma frame edge to edge at every checked viewport, with no black or empty side bands. Compare the graphic's box with its frame's box.
- A fixed-height grid or flex box that holds an `<img>` has `grid-template-rows: minmax(0, 1fr)`, and the image's parent has `min-height: 0`. This keeps the image's aspect ratio from sizing the track.
- Page layout is flex or grid. Use absolute positioning only for overlays, marks and graphic internals.
- When Figma offsets a position by a 1px hairline, build it as grid line + 1px. Do not round it to a rem value.

### Typography
- Text uses text-style classes only. Grep the section for `font-size`, `font-family`, `font-weight`, `line-height`, `letter-spacing` and `text-transform`: no match outside `typography.css` and the Known exceptions.
- Same Figma size means same live size: for every element with a style class, computed font size ÷ N is one number across the whole page (Known exceptions aside).
- Taglines, labels and nav scale with headlines and body. Resize 1512 → 1280: a `mono/14`, a nav item and a `display` text all change by the same factor.
- No section has its own text scale or floor. `--ts` stays `.1rem`, and text has no `max(`, `clamp(` or px font size (Known exceptions aside).
- Line breaks match Figma: headlines keep their set breaks and body blocks keep their line count, at 1512 and at the narrowest checked viewport.
- A text block that has a set width in Figma gets that width in rem (a 520px frame is `52rem`). Without it the text runs the full width of its column and breaks into fewer lines. At 1512 the live line count equals the Figma line count (Figma height ÷ line height). Measure the paragraph itself, not a box that holds padding or an image.
- Rows and cells that hold small text use `min-height`, not `height`. Spec-table leaders are sized in `em`.
- Preload Monark and 42dot Sans, with `font-display: swap`. Check for no visible font flash on load.

### Spacing
- Section padding, gaps and block sizes are the Figma values in rem (N px = N/10 rem). Read them from the node; do not estimate. Lines are 1px, corner brackets 2px.
- Side padding is `--grid-margin` (20px). A padding that aligns content to a grid line uses `--grid-margin` or `--grid-gutter`, never rem.
- A one-screen panel is not tighter than Figma:
  - At 1512, its free height (panel height minus content height, as a share of the panel) is within 5 points of the Figma frame.
  - At the other viewports, the free height is at least 10%.
- The side-by-side screenshot shows the same whitespace as Figma around the title, table and CTA blocks. If it looks tighter, measure and fix it before you report.

### Color
- Text, background and line colors are `var(--token)`. Grep the section for `#` and `rgb(` outside graphic-drawing code: no match.
- Every token in use exists in `tokens.css` (from the Figma collection `meshX / color`). Alpha variants are tokens (`--cream-a60`), never new rgba values.
- Graphics (SVG assets, chart internals, canvas) keep their own colors from Figma. Do not recolor them with tokens.
- Text color is never part of a text style. It comes from the token on the element.

### Components & states
- Shared patterns use the shared classes (`.spec-row` with leader, `.corners`, `.section-label`, `.cta`). A section does not redraw them.
- Content that changes per case study (table, stem chart, radial chart, KPIs) comes from `src/data/`. No figures are hard-coded in markup.
- A chart or table matches its Figma data at 1512 (counts, positions, labels) and fills its column at the other viewports.
- Compare every state frame in the node table (how it works 02–05, products tab 02–04, FAQ, use cases) with its live state.
- Hover and focus states match Figma where Figma shows them. Where Figma shows none, list them in Open items; do not invent one.
- Text strings match the Figma text nodes (diff them). Write new copy only when the user asks.

### Accessibility
- One `h1` per page, and heading levels follow the section order without skips.
- Clickable things are `<button>` or `<a>`, never a `div` with a click handler. Accordions use `aria-expanded`.
- Every interactive element shows a visible focus state.
- Text on orange and on images meets WCAG AA contrast. List any miss in the report; do not change the design color.

### Motion
- Add no animation, transition or scroll-triggered motion until the user asks for phase 3. Until then, the only motion in the build is Lenis smooth scroll, the how-it-works scene, the hero intro, the hero reveal (the airport waits pinned under the hero while the hero scrolls away) and the case study menu line (fills in 20 seconds, then the next case opens), all asked for by the user. The hover colors of the use-case cards are instant, with no transition.
- Smooth-scroll feel changes only through `LERP` in `smooth-scroll.ts`. Add no other scroll easing.
- The native scroll position stays intact. After any change, one sticky section (what we do or industries) still pins and releases correctly.
- `prefers-reduced-motion: reduce` turns off Lenis and any later motion.

### Assets
- Use the graphics and images the user exported as given, from `public/graphics` and `public/images`. Do not redraw, recompress or recolor them.
- A graphic that Figma shows as an image is an `<img>` of the exported file. A missing file gets a named `placeholder-*` file and a line in Open items. Never invent a drawing.
- Every image fills its Figma box with no bands: `object-fit: cover`, or `contain` when Figma shows the whole picture. Check at the widest and narrowest checked viewport.
- Every `<img>` has `width`, `height` and `alt` (empty for decoration), and `loading="lazy"` below the hero.
- Every `src` built from data (people slugs, industry names) returns 200 in the network panel.
- If an SVG the user exported has no named groups or ids, tell the user. They re-export with "Include id attribute" turned on. Do not add ids by hand.

### Known exceptions
These are the only allowed departures from the rules above. Add a new one only when the user approves it.
- Hero spec table and hero chart: text scale 1.1×.
- Hero lede: exactly 2 lines.
- Industries sticky offsets: 0 / 30 / 60 / 90px, with the first card flush with the top of the screen.
- Hairline offsets like 374 where the grid gives 373: grid line + 1px.

## Before reporting a section done
1. Open the section at the per-section viewports. For sticky and scroll-driven sections, scroll to the pinned state first.
2. At each viewport, take a screenshot of the section with Playwright (`locator.screenshot()`).
3. Get the Figma screenshot of the same node (`get_screenshot`) and of every state frame for that section. Compare them side by side with the 1512 screenshot: block positions, whitespace, text sizes, graphics, hairlines.
4. Check every rule in the Build checklist, with measurements:
   - type-scale ratio audit
   - grid-edge check
   - fit (`scrollHeight`)
   - overlap
   - image 200s
   - grep for hard-coded font and color values
5. Fix every miss, then repeat steps 2–4 for that section. Do not report while any mismatch is open.
6. Report in 10 lines or fewer:
   - the viewports checked;
   - what is left that differs from Figma, and why;
   - anything not checked.

   Never write "done" for something you did not check.

## Setup
Node 26 and npm 11 were used. There are no environment variables and no secrets in this project. The Figma MCP server must be connected in Claude (`get_design_context`, `get_screenshot`); it is not part of the repo.

```
npm install
npx playwright install chromium   # once per machine, about 125 MB
npm run dev                       # http://localhost:4321/
npm run build                     # static site into dist/
npm run preview                   # serve dist/
npm run check                     # measured checklist checks, needs `npm run dev` running
npm run shot -- .hero             # section screenshots into shots/
npm run shot -- .problem --name what-we-do-pinned --offset 600
```

- `npm run check` (`scripts/check.mjs`) runs at 1512x920, 1280x720 and 1920x950 with reduced motion on and checks: console errors and failed requests, the type-scale ratio of every text-style class (the hero spec table and chart are listed apart as the 1.1x exception), that the one-screen panels (`.hero`, `.how__sticky`, `.problem__left`, `.ind .card`) fit, sideways scroll, and `width`, `height` and `alt` on every image. It exits with 1 on a failure. Pass `--sizes 1440x790,2560x1300` for the full pass.
- `npm run shot -- <selector>` (`scripts/shot.mjs`) takes `locator.screenshot()` of one element at the same three viewports. `--offset <px>` scrolls past the top of the element first (the pinned state of a sticky panel), `--intro` keeps the hero intro, `--sizes` and `--name` change the viewports and the file name. Section selectors: `.hero`, `.airport`, `.problem`, `.how`, `.pi`, `.cases`, `.uc`, `.team`, `.faq`, `.foot`.
- TypeScript is not type-checked: `typescript` and `@astrojs/check` are not installed. Ask before adding them.
- Time-based checks (the hero intro) need Playwright. The Claude desktop browser pane does not run animation frames while it is hidden. In `astro dev`, `window.__gsap.ticker.tick()` in a timer drives GSAP by hand and `window.__heroIntro` is the paused-and-seekable timeline.

```
.claude/launch.json     dev server entry for the Claude desktop app (strata-dev)
public/fonts/           MonarkRegular.ttf, 42dotSans-Variable.ttf, 42dotSans-OFL.txt (declared in src/styles/fonts.css)
public/graphics/        SVG exports from Figma, a folder per use: brand, deco, hero, icons, problem, products
public/images/          photos: airport.png, case-cover.png, case-photo.png, placeholder-footer.svg
public/images/industries/   one PNG per industry card, named like the card (airports-aviation.png)
public/images/people/       one PNG per person, firstname-lastname.png
reference/              the user's demo files the code was ported from; not served
scripts/                check.mjs, shot.mjs (Playwright), split-hero-svg.mjs (one-off hero split)
shots/                  screenshot output, git-ignored
src/pages/index.astro   the one page, sections in order
src/layouts/Base.astro  head, font preloads, --vw script, .is-intro, dev grid overlay (press G)
src/components/         one file per section, plus charts/ (answer stems, source radial)
src/data/               data that changes per case (cases.ts, case-charts.ts)
src/scripts/            vanilla TS: smooth-scroll, hero-intro, text-fx, ambient-dots, how-it-works, case-autoplay
src/styles/             tokens.css, fonts.css, typography.css, global.css
```

New fonts go in `public/fonts` and get an `@font-face` in `fonts.css` plus a preload in `Base.astro`. New graphics and photos go in `public/graphics` and `public/images`, as exported, never recompressed or recolored.

## Current status
As of 2026-12-06. Nothing here is recorded in the code or git history.

### Where the build is
- Phase 1, static skeleton: every section is built from Figma with its real copy (hero, airport, What we do, How it works, Four products one layer with industries, case studies, use cases, team, FAQ, footer).
- Phase 2, interactions: the products accordion, the use-cases carousel (its cards take the Figma hover colors) and the How it works scroll scene work. FAQ items are closed and not interactive (no answers yet). The case study menu buttons switch cases, but only case 01 has content, so 02–04 are greyed out. The other Figma hover states have not been audited; the global focus ring is the only other state rule built.
- Phase 3, animation: the hero intro, the ambient dots, the hero reveal and the case study menu line are done (see Stack and Motion notes). The other motion notes are still to do.
- Phase 4, functional states: the preloader is part of the hero intro, and `prefers-reduced-motion` turns off Lenis and the hero intro. Not started: request-demo form overlay, 404, cookie banner, OG image, favicon.

### What has been checked
- No section has been through the full "Before reporting a section done" list. The Playwright setup arrived on 2026-12-06, after the sections were built; each section was measured by hand while it was built.
- `npm run check` passes at 1512x920, 1280x720 and 1920x950: no console errors or failed requests, type-scale ratio 1.0000, 0.7826 and 1.0326 times N (the hero spec table and chart are 1.1x of that), the four one-screen panels fit, no sideways scroll, images carry `width`, `height` and `alt`.
- The hero intro ran in real time in Playwright at 1512x920: it ends after about 7.1 s, scroll unlocks, `scrollY` stays 0, no console errors, and the layout does not jump when the lock is released.
- 2026-12-06 additions, measured in the browser pane at 1512x920, 1280x720 and 1920x950 (and `npm run check` passes with them): the What we do body text (52rem, 5 lines; the panel keeps 19.5% and 19.6% free height at 1280x720 and 1920x950, Figma has 24.9%), the hero reveal (airport pinned at `top: 0` for one screen, page length unchanged), the case menu (pins 2rem from the top, stops 4rem above the summary, the 20 s line fills and the cycle switches and skips greyed items, tested by enabling items in the console), the use-case hover colors (all 5 match Figma), and a line-count audit of 36 multi-line text blocks against Figma (all match). Not tested: the new motion with reduced motion on, the keyboard pause of the case menu, a Playwright side-by-side.
- Not done yet for any section: the side-by-side against the Figma screenshot and the state frames, the 1440x790 and 2560x1300 pass, the grid-edge measurement against `20 + N * col + (N-1) * 20`, and WCAG AA contrast on orange.

### Section by section
| Section | State | Left to do |
|---|---|---|
| Hero | built, intro and ambient dots done, the airport is revealed under it as it scrolls away, measured checks pass | the user has not yet reviewed the intro in a real browser; side-by-side with Figma after the intro work |
| Airport | built with the photo, no graphics on top | side-by-side |
| What we do | built, left panel sticky and fits, body text 520px wide (5 lines as in Figma) | side-by-side; the 4 card graphics are the user's SVG exports |
| How it works | built, scroll scene from the demo | side-by-side with state frames 02–05; the scene file is `@ts-nocheck` |
| Four products + industries | built, accordion works, industries cut 10% and the last card clears the case image | side-by-side with tab frames 02–04; no layered-graphic motion yet |
| Case studies | case 01 only, content from `src/data/cases.ts`, sticky menu with the 20 s line and auto-switch | cases 02–04 content and chart data (the switching itself is built); side-by-side |
| Use cases, team | built, carousel works, card hover colors from Figma 551:119526 | side-by-side; exported hover icons; final team photos |
| FAQ | closed list of 8 questions | answers, open-state design, accordion |
| Footer | built on the grid | the real footer photo (see Open items) |

### Known differences and risks
- The hero intro ends with a snap of at most half a pixel: GSAP rounds the moving picture to whole pixels and the static layout is fractional. Not visible.
- `hero-graphic.svg` has no ids, so `scripts/split-hero-svg.mjs` split it by paint order into `hero-graphic-bg.svg` and `hero-graphic-tiers.svg`. If the user re-exports separate layers, drop them in and delete the script.
- Fonts are TTF; the 42dot Sans variable file is 5.6 MB. Convert to subset WOFF2 before launch. The Monark web-embedding license is unchecked.
- The photos are unoptimised PNGs (`airport.png` about 2 MB). The rule is to use exports as given, so ask the user before converting.
- `footer-image.png` sits in the project root and is not used.

### Next steps, in order
1. The user reviews the hero intro in a real browser. The timing lives in `hero-intro.ts` (timeline labels and durations), `text-fx.ts` (`IN`, `HOLD`, `OUT`, `D`) and `ambient-dots.ts` (dot count, `size`, hop speed).
2. Run the full "Before reporting a section done" pass, hero first, with `npm run shot` against the Figma screenshots, then the 1440x790 and 2560x1300 pass.
3. Wire the footer photo. Ask the user for the FAQ answers, the case studies 02–04 data and the final team photos.
4. Finish phase 2: FAQ accordion with `aria-expanded`, and the other hover states from Figma (the use-case cards are done).
5. Phase 3 for the other sections, in this order: products layered graphic, How it works polish, industries, spec-table leaders drawing in, section reveals.
6. Phase 4: request-demo form overlay (the user supplies the fields), 404, cookie banner, OG image, favicon.
7. Mobile and tablet when the user sends the frames; re-base the root size as in the Scale bullet.
8. Before launch: WOFF2 fonts, image optimisation with the user's approval, the Monark license, the contrast list.
