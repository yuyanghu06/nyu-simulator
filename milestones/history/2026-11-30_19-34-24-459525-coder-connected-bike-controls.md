# Connected docks, controls and the map

- Local timestamp / acting role / milestone: 2026-11-30T19:34:24.459525-05:00 / coder / Citi Bike stations and pedestrians
- Requested scope: Borrow bikes at a dock, dismount with the interaction key and add map discovery.
- Starting repository state: The isolated checkout used the original callable campus bike from c4682b4.
- Work performed / changed files: Updated the player, interaction handler, HUD, settings, map and game startup. Documented the controls.
- Decisions: Put dismount first while mounted. Use the same interaction action at stations. Keep B and G available and show the current interaction key.
- Checks and evidence: Formatting, the 73-test suite, the production build and diff check passed. The player and startup files each use 499 physical lines.
- Resulting state / acceptance: The feature is connected in the local game.
- Remaining work and handoff: Independent browser and review passes are pending.
