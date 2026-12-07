# Prompt to paste into Claude Code

Files: copy this folder to `/reference/buttons/` in the repo.

---

Task: the pixel-fill hover for the primary and secondary buttons (phase 3).

1. Read `reference/buttons/buttons-hover-spec.md` and `reference/buttons/buttons-hover.js`. Do not open `fonts.css`; it is only base64 fonts for the reference page.
2. Port the logic in `buttons-hover.js` into one reusable button component with primary / secondary options. Do not re-derive the numbers.
3. Apply it to every `cta-demo`, `item-link` and `industry-link` instance (spec section 1). Secondary uses S1 by default, with S2 behind a flag.
4. Add one line to CLAUDE.md that points to `reference/buttons/`.
5. Report:
   - the self-check in spec section 5 (2 screenshots per button type);
   - which label method you chose (spec section 3);
   - the variables in section 4.
