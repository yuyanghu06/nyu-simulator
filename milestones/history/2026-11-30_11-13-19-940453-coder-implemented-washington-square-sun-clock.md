# Implemented the Washington Square sun clock

- Local timestamp / acting role / milestone: 2026-11-30T11:13:19.940453-05:00 / coder / campus HUD and lighting
- Requested scope: Follow New York sun and sunset from the actual instant on the player's device.
- Starting repository state: Manual time controls were removed. SunCalc and the campus coordinates were selected.
- Work performed / changed files: Pinned SunCalc in package.json and the lockfile. Added src/campus-sun.js and updated src/atmosphere.js for a day, amber dusk and navy night sky.
- Decisions: Use America/New_York for the local day and actual sunset and sunrise for the fixture switch. Update daylight shadow direction about every 30 seconds while keeping the night fill fixed.
- Checks and evidence: Node checks passed for exact summer and winter boundaries in New York, Los Angeles and Tokyo. Confirmed dusk and night colors, no repeated night shadow refresh, matching 2026-11-30 sunset and production code formatting.
- Resulting state / acceptance: The solar clock and atmosphere are implemented. Fixture visuals are being integrated.
- Remaining work and handoff: Check the live switching of fixture materials and sky in Chrome.
