# Confirmed player movement scope

- Local timestamp / acting role / milestone: 2026-11-30T11:01:23.381654-05:00 / orchestrator / player-movement.
- Requested scope: match https://stanfordsimulator.com/ movement and animation; keep current voxel look; capture cursor and automatically turn with mouse.
- Starting repository state: other chats actively edit neighborhood and arch models. Their source and records are preserved. Player source unchanged at baseline.
- Work performed / changed files: read startup records, shared workflow, player/character/UI source and tests; inspected live Stanford site; assigned independent researcher and planner. Added this milestone guide and scope record.
- Decisions: preserve character geometry/colors and current keyboard speeds. Mouse controls view/facing without dragging, WASD travels, Escape releases. No public release in this pass.
- Checks and evidence: source shows snap facing, fixed stride for walking/running/air, and held-button look. Live reference confirms camera-follow movement and retained facing after stopping. Planning/research not complete.
- Resulting state / acceptance: scope confirmed; implementation pending bounded plan.
- Remaining work and handoff: complete reference/planner report, implement, independent browser/tests/evaluation, journal each pass.
