# Reproduced the hair color bug in Chrome

- Local timestamp / acting role / milestone: 2026-11-30T19:41:43.745069-05:00 / tester / female avatar
- Requested scope: Find out why the existing Hair swatches appear to change only the top.
- Starting repository state: The same browser check was run on the released c4682b4 model before the new source was applied.
- Work performed / changed files: Compared Soft black and Blond from four angles in the character preview and in play. Recorded the outcome and evidence paths.
- Decisions: Add a focused regression check that changes a visible Female avatar from Soft black to Blond.
- Checks and evidence: Crown and back panel changed color, while the separate side locks stayed black. The old face builder created the two locks without adding them to the pieces the color picker updates. Comparison images are in artifacts/female-avatar-styling/tester/ with the before-desktop prefix.
- Resulting state / acceptance: This confirms a color bug in addition to the visibility problem recorded in the plan. The earlier source check had missed the two untracked locks.
- Remaining work and handoff: Run the same browser flow on the new mesh and verify that every visible hair section changes.
