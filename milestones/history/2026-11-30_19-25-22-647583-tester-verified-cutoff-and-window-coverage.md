# Verified the cutoff and window coverage

- Local timestamp / acting role / milestone: 2026-11-30T19:25:22.647583-05:00 / tester / avatar and building lights
- Requested scope: Verify the selectable female avatar and the 10 p.m. New York building light cutoff before pushing to GitHub.
- Starting repository state: The two features and the revised foundation materials were implemented.
- Work performed / changed files: Checked all mapped night panes by footprint. Corrected the one wall whose surface center matched its neighbor and added a check that catches mapped NYU panes left on the overnight schedule.
- Decisions: Check window assignments against all campus footprints and compare the same views across the cutoff.
- Checks and evidence: All 73 tests and the production build passed. Chrome stepped through 9:59:59.999 p.m., 10 p.m., midnight and daylight. Saved matched day and night views of the eight models, Tisch Hall and four campus map buildings, including the Faculty of Arts and Science.
- Resulting state / acceptance: Passed. Each campus profile has lit windows before 10 p.m. and no overnight panes. Bobst and public lamps remain on at 10 p.m.
- Remaining work and handoff: Push the checked release to main and verify the public game.
