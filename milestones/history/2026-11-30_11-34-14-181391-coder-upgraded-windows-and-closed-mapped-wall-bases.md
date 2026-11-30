# Upgraded windows and closed mapped wall bases

- Local timestamp / acting role / milestone: 2026-11-30T11:34:14.181391-05:00 / orchestrator implementing architecture / window quality and sidewalk detail
- Requested scope: improve window quality across building assets and fix the reported floating building.
- Starting repository state: known townhouse foundations already complete. Shared checkout was updated to 105e477; existing local work was preserved. Reused the updated paired day and night glazing texture.
- Work performed / changed files: added window art, beveled window surrounds, source-floor checked foundation strips and restored lower window bays. Wired them into context and campus window fitting. Audited eight custom building modules, which already fit glazing and framing to the model instead of using the generic panes.
- Decisions: use varied apartment, modern and campus glazing across all city tiles, with actual beveled trim concentrated on visible lower stories. Close source floor edges down to mapped paving or the scene's rendered ground plane where paving is absent. Keep original upper walls, roofs, palette and footprint.
- Checks and evidence: all five existing neighborhood tests pass. Loaded-world scan reports beveled windows on all16tiles and612 lower-floor windows. Reported red block source wall starts at4.7337m and corrected midpoint meets paving at0.1800m. Initial broader suite showed one expected bounds test needing separation for new projecting/lower geometry and preexisting/concurrent unrelated route failures.
- Resulting state / acceptance: architecture ready for independent geometric checks and browser proof. Sidewalk props implementation and full integration checks pending.
- Remaining work and handoff: strict dedicated tests for source base and new window depth, complete fixtures and acquire multi-side pictures. Distinguish shared-checkout baseline failures from regressions in this pass.
