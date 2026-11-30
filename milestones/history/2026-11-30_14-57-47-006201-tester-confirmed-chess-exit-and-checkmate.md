# Confirmed desktop mouse capture and checkmate

- Local timestamp / acting role / milestone: 2026-11-30T14:57:47.006201-05:00 / tester / chess mini-game
- Requested scope: Confirm focused-browser mouse capture and the result of a complete match.
- Starting repository state: Desktop and touch play had passed. The first desktop browser profiles could not acquire pointer lock.
- Work performed / changed files: Ran focused headed Chrome, played a six-move game to Black checkmate, and added the expected three chess characters to the collision check.
- Decisions: Use the focused Chrome result for desktop mouse behavior.
- Checks and evidence: Mouse capture was active before E, released when chess opened, and returned automatically after both Escape and Stand up. Checkmate stayed on screen after another square click. All nine collision tests and the final 61-test CI and production build passed. Results and images are in artifacts/chess-mini-game/checks.md.
- Resulting state / acceptance: The final browser and project checks passed.
- Remaining work and handoff: Local preview and screenshots are ready.
