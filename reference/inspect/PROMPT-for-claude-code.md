# Prompt to paste into Claude Code

Files: copy this folder to `/reference/inspect/` in the repo, and the files in `assets/` to the site's image folder.

---

Task: add the image and motion to the section-airport block and the 4 industry cards (phase 3). Scope is images and motion only.

1. Read `reference/inspect/inspect-motion-spec.md`, section 0 first, and `reference/inspect/reference/inspect-motion.js`. Do not open `fonts.css` or `reference/context/`.
2. **Keep everything the site already has as it is:** layout, sticky stacking, copy, text effects, buttons and the cards' text side. Only add the image block motion, and animate the airport spec table in place.
3. Port `mountInspect()` and `rowsMotion()` into one reusable component. Mount it on the airport section's image area and on each card's `industry-image` block, with the config in spec section 2. Do not re-derive the numbers.
4. Use the photos and dot-map PNGs from `assets/`. Do not use the Figma SVG dots.
5. Each block plays once when it scrolls into view (55% visible). Reduced motion shows the end state.
6. Add one line to CLAUDE.md that points to `reference/inspect/`.
7. Report:
   - the self-check in spec section 6;
   - the variables in section 5.
