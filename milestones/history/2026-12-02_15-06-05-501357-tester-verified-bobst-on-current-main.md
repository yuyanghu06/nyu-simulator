# Verify Bobst on the combined release build

- Local timestamp / acting role / milestone: 2026-12-02T15:06:05.501357-05:00 / tester / Bobst Library atrium
- Requested scope: Confirm the current release checkout can be played before pushing it.
- Starting repository state: Current main plus the completed Bobst changes and camera port.
- Work performed / changed files: Kept the simulator checks, moved their shared fixture, and added the Bobst walkthrough in its own test file. Walked through Bobst in desktop Chrome on the combined production preview.
- Decisions: Use the existing map stop and native keyboard and mouse controls for the release check.
- Checks and evidence: All 74 tests, formatting and the production build passed. Desktop Chrome chose Bobst on the map, crossed the doorway, looked up at the skylight, walked between the seating groups and returned to the sidewalk. Every sampled interior step was at 0.18 m. No browser failures. Evidence is in artifacts/bobst-atrium-release/combined.
- Resulting state / acceptance: Combined release tests passed.
- Remaining work and handoff: Independent review, GitHub push and public browser check.
