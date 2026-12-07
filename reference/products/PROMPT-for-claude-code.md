# Prompt to paste into Claude Code

Files: copy this folder to `/reference/products/` in the repo, replacing v1.

---

Task: the Products layer stack graphic motion, v2 (phase 3, this graphic only).

1. Read `reference/products/products-layers-spec.md` and `reference/products/reference/products-layers.js`. Do not open `svg-data.js` or the SVG files; only inline the SVGs.
2. Port the logic in `products-layers.js`: `build()`, `frame()`, `go()`, `step()` and `stepDone()`. Do not re-derive the numbers. Ship the fade version of the skip, and drop the sweep test code (spec section 0).
3. Wire it to the Figma accordion in `section-products-industries` (`530:79287`): opening MX-01 … MX-04 asks for level 0 … 3.
4. Point the "Products graphic" line in CLAUDE.md to these files and say v2.
5. Report:
   - the self-check in spec section 6;
   - the variables in section 5.
