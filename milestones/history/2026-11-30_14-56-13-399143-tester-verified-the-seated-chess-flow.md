# Verified the seated chess flow in Chrome

- Local timestamp / acting role / milestone: 2026-11-30T14:56:13.399143-05:00 / tester / chess mini-game
- Requested scope: Check the normal map, seating, board play, and walking return on desktop and touch.
- Starting repository state: The second table, empty stool, overhead board, and local opponent were implemented.
- Work performed / changed files: Updated the character count check and played through the normal game in headed and headless desktop Chrome and in 390 by 844 touch emulation. Recorded screenshots and browser results.
- Decisions: Shortened the floating label to Park Chess and aimed the map arrival slightly toward the new table after the first phone run showed clipping. The final label and prompt fit.
- Checks and evidence: Reached the table via the map and started with E or Interact. No dialog opened. Illegal e2–e5 was rejected, e2–e4 succeeded, and Black played Nc6. Played another turn, stood up, walked, reopened the map, and re-entered a fresh match. Checked departure while the AI reply was pending. Both original players and the new regular are visible at desktop arrival. See artifacts/chess-mini-game/desktop, headed, and mobile. No browser or network errors were recorded.
- Resulting state / acceptance: The requested play flow passed on desktop and touch.
- Remaining work and handoff: The isolated desktop browser initially denied native pointer lock. The evaluator checked the input-release code and focused tests. A follow-up check is attempting focused-browser capture.
