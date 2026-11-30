# Built seated park chess

- Local timestamp / acting role / milestone: 2026-11-30T14:52:37.880310-05:00 / coder and orchestrator / chess mini-game
- Requested scope: Add a playable match at a second table with an empty stool and a duplicated third regular.
- Starting repository state: The existing two regulars used a decorative table at the northwest plaza.
- Work performed / changed files: Added the table, chess.js, original board meshes, local opponent, click and tap selection, turn display, promotion choices, seated avatar, overhead camera, and standing return. Recorded the user’s request in notes.md and updated the source and asset guides.
- Decisions: White plays first. The opponent considers each legal move and a reply. The game starts fresh each time the player takes the stool. The previous walking position returns when the player leaves.
- Checks and evidence: The coder picked all 64 squares from a rotated overhead camera, checked that a capture removed a piece and showed a ring, found immediate AI checkmate, and verified legal AI choices across 32 plies without position or move-history changes. All 29 focused checks passed. The full formatting check, 58 tests, and production build passed. The build printed a bundle-size warning.
- Resulting state / acceptance: The feature is implemented locally and ready for independent Chrome checks.
- Remaining work and handoff: Verify normal entry, seat and board views, real desktop and touch moves, AI reply, and exit. Review the final evidence.
