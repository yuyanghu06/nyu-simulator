# Verified the same ground and arch geometry

- Local timestamp / acting role / milestone: 2026-11-30T14:06:11.620265-05:00 / tester / campus memory
- Requested scope: Independently check that the smaller data preserves real campus geometry and gameplay.
- Starting repository state: The original comparison used d4d4d84. The final candidate uses the same two source edits atop 08b17a3.
- Work performed / changed files: The tester compared old and new sampling over a campus-wide grid, each triangle's corner and edge samples, and each arrival area. The tester compared expanded arch attributes, bounds, and transforms and completed a separate Chrome play session.
- Decisions: Use exact JavaScript numbers for height matches and expanded raw attributes for arch matches. Check real map arrival and walking above the raised plazas.
- Checks and evidence: Ground matched at 804,757 points on the first base and 809,824 points across 24 ground meshes after the street release. All 209,338 arch triangles and attributes matched both times. Independent Chrome verified eight walk and travel captures per build with no errors. The final candidate passed all 58 tests and the production build.
- Resulting state / acceptance: Exact geometry, independent Chrome play, and full project checks passed.
- Remaining work and handoff: Independent evaluator to review source scope and verification before local integration.
