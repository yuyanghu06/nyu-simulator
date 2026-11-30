# Captured matched park views before the shader change

- Local timestamp / acting role / milestone: 2026-11-30T12:59:14.502110-05:00 / tester / campus atmosphere
- Requested scope: Establish the previous appearance and graphics performance for comparison.
- Starting repository state: The running local dev game still used its original gradient and distant fog.
- Work performed / changed files: Opened the normal title screen in isolated Chrome, entered the game, turned the camera and used the map to reach Washington Square Fountain. Captured four 1440×900 shots at noon New York time.
- Decisions: Repeat the same coordinates, facing, viewport and time for the final views.
- Checks and evidence: All four settled views showed a median of 60 frames per second, with 103, 579, 630 and 280 draws. No browser errors were captured. Images and measurements are under artifacts/atmosphere-independent/baseline.
- Resulting state / acceptance: Independent baseline complete.
- Remaining work and handoff: Repeat after implementation and test cloud motion, sunset, night and the narrow viewport.
