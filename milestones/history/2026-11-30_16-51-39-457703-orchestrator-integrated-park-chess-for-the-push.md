# Integrated park chess with the local update

- Local timestamp / acting role / milestone: 2026-11-30T16:51:39.457703-05:00 / orchestrator / Gould Plaza renovation
- Requested scope: Preserve the current public chess game in the plaza release.
- Starting repository state: The merge had overlapping player input and camera code.
- Work performed / changed files: Connected the chess session to the current prompt and remapped controls. Retained the correct seat pose, chess camera, walking camera, map arrival and release of mouse capture.
- Decisions: Keep the chess controls hidden until a player sits. Reuse the same interaction for keyboard and phone.
- Checks and evidence: Installed the merged locked dependencies. Formatting, source line limits and diff check passed. Combined tests are underway.
- Resulting state / acceptance: Code and project notes merged without dropping the original release records.
- Remaining work and handoff: Verify the combined game in Chrome and obtain review.
