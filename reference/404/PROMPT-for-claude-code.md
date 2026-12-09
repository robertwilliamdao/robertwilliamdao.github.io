# Prompt to paste into Claude Code

Files: copy this folder to `/reference/404/` in the repo.

---

Task: the full-screen graphic for the 404 page (phase 3).

1. Read `reference/404/404-graphic-spec.md` and `reference/404/reference/404-graphic.js`.
2. Port the JS into a 404 page background component: one full-viewport canvas, cream on ink. Do not re-derive the numbers. Leave out the dev controls (spec section 0).
3. Reuse the hero's geometry constants where the codebase already has them (`G`, `L`, the iso projection). Keep the values identical.
4. Use `404-still.png` as the reduced-motion and no-JS fallback.
5. Add one line to CLAUDE.md that points to `reference/404/`.
6. Report the self-check in spec section 5 and the variables in section 4.
