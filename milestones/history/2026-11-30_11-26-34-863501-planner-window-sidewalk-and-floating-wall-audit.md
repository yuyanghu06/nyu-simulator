# Planned window and sidewalk detail with floating-wall audit

- Local timestamp / acting role / milestone: 2026-11-30T11:26:34.863501-05:00 / planner and orchestrator / window quality and sidewalk detail
- Requested scope: improve window quality throughout the map, add sidewalk lamps, postboxes, posters and graffiti, and fix the reported floating building.
- Starting repository state: prior building pass complete locally; other arch/tree and player work is in the shared checkout.
- Work performed / changed files: inspected previous screenshots and existing wall/window/ground builders. Planner found the source red walls in tile-1_1 start at 4.73 m while the adjacent sidewalk is at 0.18 m. Opened this journal and assigned sidewalk implementation separately from architecture.
- Decisions: keep mapped colors, silhouettes and footprints. Audit all loaded building families and mapped sidewalk sides. Use richer shared glass and depth on reachable fronts and grounded sidewalk props with original print art.
- Checks and evidence: actual source wall/paving elevations and prior street screenshot show the gap. The previous foundation fix only covers explicitly known townhouses.
- Resulting state / acceptance: implementation underway; no pass claimed.
- Remaining work and handoff: geometry and placement work, independent browser pictures, tests and evaluation.
