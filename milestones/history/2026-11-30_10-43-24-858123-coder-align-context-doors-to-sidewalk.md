# Fit context entrances to the sidewalk

- Local timestamp / acting role / milestone: 2026-11-30T10:43:24-05:00 / coder / building façades and block-style trees
- Requested scope: Correct the raised doors found during review.
- Starting repository state: Context façades were drawn before mapped sidewalks were loaded. The old ground-floor check used a single world height.
- Work performed / changed files: Moved the build of tile façade details after ground sampling is ready in src/world.js. Updated src/architecture/context-facades.js to read the nearby pedestrian ground and fit the thresholds to it.
- Decisions: A continuous ground-level treatment needs a nearby sidewalk. Walls above it receive upper-storey windows. Door heights follow the sidewalk at each bay.
- Checks and evidence: Loaded the real campus models. The builder produced 6,666 clad wall panels, 4,156 with fitted openings, and 45 sidewalk-checked entries. The corrected arch walk rendered in Chrome with no reported warnings or errors.
- Resulting state / acceptance: Code in place. Independent tester and evaluator are checking the final geometry.
- Remaining work and handoff: Finish checks and publish.
