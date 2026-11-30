# Implemented warm windows and LED fixtures

- Local timestamp / acting role / milestone: 2026-11-30T11:15:36.063282-05:00 / coder / campus HUD and lighting
- Requested scope: At sunset, light a stable mix of building windows, lamp lenses, sidewalks, the arch and a few existing entrance edges.
- Starting repository state: Street lenses used constant emission and the façade textures had no night emission. The sun clock was ready.
- Work performed / changed files: Split the window atlas into src/architecture/facade-glazing.js, added an emission mask, attached lamp pool coordinates and added LED anchors to Kimmel and Global Center. Added src/night-lighting.js to switch the materials and effects.
- Decisions: Keep window frames and daytime texture unchanged. Batch façade windows and ground pools. Use only two shadowless spotlights for warm illumination on the actual arch.
- Checks and evidence: Real-campus Node load confirmed 16 window batches, 36,630 lit panes out of 87,419, 77 lamp pools, three LED strips and two arch uplights. The diffuse atlas copies match all previous texels. Day, night and day again toggled the material and effect states. All 14 tests, focused formatting and diff check passed.
- Resulting state / acceptance: Night fixtures are implemented and the code is stable for independent visual checks.
- Remaining work and handoff: Check street-level night and daylight screenshots.
