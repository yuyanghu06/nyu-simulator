# Added floating multiplayer titles

- Local timestamp / acting role / milestone: 2026-11-30T13:58:22.777982-05:00 / coder / campus multiplayer
- Requested scope: Give other connected players numbered overhead titles and keep their models in the draw list.
- Starting repository state: The current main commit drew remote avatars with the shared character model and drew existing encounter titles with transparent sprites.
- Work performed / changed files: Updated src/remote-players.js to attach `play #x` above each peer, keep its meshes and title eligible for drawing, and dispose owned title resources on departure.
- Decisions: Reuse the existing white lettering and shadow. Attach titles after the body animation is initialized. Retain normal scene depth and the existing multiplayer messages.
- Checks and evidence: Prettier and a Node smoke check passed for numbering, motion, map travel, culling flags, depth and disposal.
- Resulting state / acceptance: Implementation ready for independent testing.
- Remaining work and handoff: Check the titles in Chrome with two game sessions and run the full project checks.
