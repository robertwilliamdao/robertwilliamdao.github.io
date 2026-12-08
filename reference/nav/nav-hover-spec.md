# Nav: hover spec (drawn brackets + letter scramble)

**Files to read:**
- this spec;
- `reference/nav-hover.js` (about 45 lines). It is the source of truth for every number. Port it; do not re-derive it.
- The CSS is in the `<style>` of `reference/nav-hover-reference.html` (about 40 lines). The bracket timings live there.

**Do not open `reference/fonts.css`.** It is base64 font data for the reference only. Use the site's Monark files.

**To watch it:** open the reference and hover. Slow ×4 helps.

**Figma:** `header` (`611:59896`), and every instance of it on the site. This version is for the orange hero. The same rules apply on cream, because the ink stays ink.

**Phase:** motion is phase 3.

## 1. Rest state

- **No item has brackets at rest.** That includes the current page and the CTA.
- **This changes Figma:** Figma shows `[ PLATFORM ]` and `[ REQUEST A DEMO ]` with brackets. Mai's decision is no brackets at rest.
- **Room for the brackets:** every item keeps room for `[ ` and ` ]` in the text flow. The glyphs are transparent. Showing the brackets therefore never moves the layout. Separators stay `   /   `, as in Figma.

## 2. Hover

There are two parts, and both start on `mouseenter`.

**Brackets, drawn rather than typed.** Each bracket is a 1px ink upright, 12px tall, with two 4px ticks. It is the same idea as the corner marks used across the site.

| | Hover in | Leave |
|---|---|---|
| Upright | Grows from its middle: 180ms, power3 in-out | Shrinks to its middle: 140ms, starting 60ms after leave |
| Ticks | Run out from the upright: 140ms, power3 out, starting 140ms after enter | Retract first: 100ms |

**Letter scramble.**
- On enter, every letter flips through random glyphs (A–Z, 0–9, `# / + - _ : .`) every **40ms**.
- Letter *i* lands on its real glyph at **90 + 35 × i ms**, so the word settles left to right. For example, PRODUCTS is done in about 0.35s.
- Spaces stay spaces.
- **No layout shift:** each letter is a span fixed to the width of its real glyph.
- It plays on enter only. Leaving runs only the bracket out.
- Re-entering restarts it.

## 3. Build notes

- **Accessibility:** keep the real label for screen readers. Set `aria-label` on the link with the clean word, and `aria-hidden` on the letter spans and brackets.
- **Keyboard:** `:focus-visible` triggers the same as hover (brackets plus scramble). Keep a visible focus ring as well.
- **`prefers-reduced-motion`:** no scramble. The brackets appear with no transition.
- **Touch:** no hover state.
- **Width check:** if the site's Monark files differ from the reference fonts, re-measure the letter widths after `document.fonts.ready`. The reference already does this.

## 4. Open items (variables; list them in your report)

- **Timings:** scramble `FLIP` 40ms and `SETTLE` 90 + 35 × i; bracket timings in the CSS.
- **Current-page indicator:** with no brackets at rest, nothing marks the current page. Ask Mai before adding one.

## 5. Self-check (keep it light)

**Screenshots:** at 1512, two screenshots next to the reference:
- mid-scramble on PRODUCTS (about 120ms);
- the finished hover on REQUEST A DEMO.

**Layout check:** log the separators' x positions before and during a hover. They must be equal.
