# Planned floating multiplayer titles

- Local timestamp / acting role / milestone: 2026-11-30T13:57:18.115355-05:00 / planner / campus multiplayer
- Requested scope: Pull GitHub main, put `play #x` above online players in the existing text style, and keep connected players rendered.
- Starting repository state: Fast-forwarded main from 43c598c to d4d4d84 while preserving the local chess release record and in-progress street work. The RAM optimization request was sent to the requested chat.
- Work performed / changed files: Reviewed the current multiplayer, avatar and floating text code.
- Decisions: Number other players in order of appearance for each viewer. Use the existing transparent white text, anchor it above the head, keep normal scene depth, and remove it with the avatar on a confirmed departure.
- Checks and evidence: Existing peer updates run every frame. The individual avatar meshes and new text sprites must opt out of camera-frustum culling to stay in the render queue.
- Resulting state / acceptance: Planned. Verify text style, stable numbering, motion, distance, return to view, departure and cleanup.
- Remaining work and handoff: Implement the renderer changes, run the project checks, and verify the browser result independently.
