# Corrected entrances and bounded street-facing detail

- Local timestamp / acting role / milestone: 2026-11-30T11:09:07.776221-05:00 / coder, serialized by orchestrator / individual surrounding buildings
- Requested scope: resolve independent placement, coverage and geometry findings.
- Starting repository state: first detailed pass had unsupported raised doors, missing depth on long north setbacks, and excessive back-wall trim after an interim fix.
- Work performed / changed files: context-facades and neighborhood-detail now decide rise only after step support is proven; accept actual sidewalks at4/5m for rowhouse setback fronts; restrict deep trim to actual street fronts; reject proposed doors whose real approach is outside playable bounds or blocked. world.js passes the existing collision check. campus-context.js retains the accepted known non-rowhouse NYU treatment.
- Decisions: no paths/steps across absent mapped ground; low thresholds for those setback entrances. Existing source shapes/colors remain. New geometry stays batched in one mesh per tile.
- Checks and evidence: coder measured47,806,848bytes and573,480triangles of added detail,47,790boxes,4,649framedwindows and18stoops after restriction (down from118MB interim state). Scoped independent test module passes4/4 with actual wall/door/ground/step/collision checks. Final browser route and all-repository CI pending.
- Resulting state / acceptance: implementation corrections complete for final independent testing and evaluation; no final acceptance yet.
- Remaining work and handoff: stabilize fresh browser checks amid concurrent player/arch/fence work, inspect all surrounding sides and collect final test/evaluation evidence.
