# Scoped seated chess play

- Local timestamp / acting role / milestone: 2026-11-30T14:46:40.859934-05:00 / planner / chess mini-game
- Requested scope: Play chess against a park regular from directly above the physical board while seated.
- Starting repository state: Both stools were occupied. Street interaction said hello and the walking controls captured the mouse.
- Work performed / changed files: Identified the existing chess scene, chair coordinates, seated rig, walking camera, touch controls, and encounter handoff.
- Decisions: Keep both regulars, free the near stool, reuse the seated pose with an explicit reset, and take board input with the normal canvas.
- Checks and evidence: Inspected scene-props.js, street-scenes.js, characters.js, player.js, player-input.js, and main.js.
- Resulting state / acceptance: Bounded to location, player seat, playable board, basic opponent, and returning to walking. Chess runs locally in the browser.
- Remaining work and handoff: Implement, check the rules and playable flow on desktop and phone, and review screenshots.
