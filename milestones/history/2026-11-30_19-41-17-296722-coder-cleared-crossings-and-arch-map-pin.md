# Improved first crossings and uncovered the Arch dock pin

- Local timestamp / acting role / milestone: 2026-11-30T19:41:17.296722-05:00 / coder / Citi Bike stations and pedestrians
- Requested scope: Resolve the sampled missed crossings and the label that covered the Arch bike station on the map.
- Starting repository state: The map list and docks worked. The Arch landmark label visually covered the blue dock dot. The first ride sometimes passed usable space without finding a crossing.
- Work performed / changed files: src/bike-pedestrians.js spreads candidate distances across the existing range from a random starting distance and tries again sooner if the route is blocked. src/map-ui.js shifts the Arch label to the right.
- Decisions: Keep paved and unobstructed crossings, the choice of walker and direction, and the longer delay between later crossings.
- Checks and evidence: All 300 fresh rides detected a crossing with all three outfits represented. The slowest first crossing in the repeated sample took about 0.63 seconds of game time. Formatting, all 73 tests and the production build passed.
- Resulting state / acceptance: The local changes are ready for the final independent verification of the bike and map.
- Remaining work and handoff: Finish saved Chrome pictures and the independent review.
