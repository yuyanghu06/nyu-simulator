# Completed in-world park chess

- Local timestamp / acting role / milestone: 2026-11-30T14:57:06.695807-05:00 / orchestrator / chess mini-game
- Requested scope: Add an in-world overhead game with a seated avatar, basic AI, and a new regular while keeping the original pair.
- Starting repository state: Independent desktop and touch play had passed. The isolated desktop automation had initially failed to acquire native mouse capture.
- Work performed / changed files: Reviewed focused Chrome evidence, completed the milestone, and prepared the actual in-game pictures for the user.
- Decisions: Keep the completed feature local. Re-entering the table starts a fresh match.
- Checks and evidence: In focused headed Chrome, mouse capture was active on arrival and cleared on entering chess. The real click-through of a six-move game displayed Checkmate. Black wins. A later board click did not change the result. Evidence is in artifacts/chess-mini-game/headed-focus and terminal, with 390 px touch play in mobile. Final npm run ci passed formatting, 61 tests and the build. git diff --check passed.
- Resulting state / acceptance: Complete locally after independent testing and review. The original two regulars remain seated, and all requested play and exit behavior works in the browser.
- Remaining work and handoff: The local preview is available at http://127.0.0.1:5178/.
