# Verified arch geometry and walking

- Local timestamp / acting role / milestone: 2026-11-30T11:06:28.892477-05:00 / tester, serialized by orchestrator / Washington Square Arch
- Requested scope: More faithful Washington Square Arch and fences where park paths meet grass.
- Starting repository state: Detailed model implemented; independent tester assigned dedicated tests/arch-fences.test.js and docs/arch-verification.md.
- Work performed / changed files: Added four meaningful independent checks using actual geometry, ray intersections and full world loading. Reviewed south/north/ceiling Chrome model captures.
- Decisions: Test actual rendered geometry and physical obstacles rather than repeat the constructor data. Keep sculptural approximation explicit.
- Checks and evidence: Four tests PASS in4.24s: actual bounds17.3228×22.4028m, opening rays above14m and curved shoulders,55base samples match collisions, mapped placement and face normals correct, old GLB not requested, all arrivals open, player walks through opening.
- Resulting state / acceptance: Arch geometry and behavior accepted by tester; final actual-game browser checks and fence tests pending.
- Remaining work and handoff: Extend independent tests to finished fence geometry and reachable encounters; evaluator reviews final evidence.
