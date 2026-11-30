# Building and tree verification passed

- Local timestamp / acting role / milestone: 2026-11-30T10:44:41-05:00 / tester / building façades and block-style trees
- Requested scope: Check wall details, lighting and visibility from walking height. Verify the new doors, campus trim and tree blocks with the actual models.
- Starting repository state: The façade and tree pass was implemented. The first review had flagged raised doors, and the correction was applied during the test pass.
- Work performed / changed files: Added four focused behavior checks in tests/simulator.test.js and recorded browser evidence in docs/facade-verification.md.
- Decisions: Use the actual GLBs and sidewalk triangles. Repeat browser views on the corrected build.
- Checks and evidence: All 12 tests passed. Checked all 45 generated entrances against nearby sidewalk heights. Walked the arch, east and west sidewalks, Bobst, Stern, Courant and Lipton. Camera changes worked. Settled local Chrome views reported 60 fps with no console warnings or errors.
- Resulting state / acceptance: PASS. Verified façade geometry, walking, accessible campus plaques and solid block canopies.
- Remaining work and handoff: Evaluator to confirm the correction. Publish the verified tree and façade changes.
