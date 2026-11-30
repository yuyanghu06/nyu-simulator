# Required setback coverage and bounded geometry

- Local timestamp / acting role / milestone: 2026-11-30T11:07:04.785861-05:00 / evaluator and tester, serialized by orchestrator / individual surrounding buildings
- Requested scope: verify detailed street fronts and playable performance.
- Starting repository state: modeled detail available, raised-door support fix applied, browser checks in progress.
- Work performed / changed files: independent tester compared north curb before/after; evaluator inspected actual Two Fifth Avenue wall panels and measured loaded geometry. Coder added setback-aware frontage detection and preserved the earlier known non-rowhouse NYU algorithm in campus-context.js. Review is read-only; orchestrator assigned targeted fixes.
- Decisions: separate street-front classification from close step support. Detect actual sidewalks at 4–5m for setback fronts; do not create paths/steps across absent mapped ground. Render detailed windows on those verified fronts. Restrict deep window detail to verified street/setback fronts rather than every residential back wall.
- Checks and evidence: main north red wing walls had no walk hit within 3.2m but did at 4m. Initial unrestricted rowhouse trim expanded new geometry to 1,409,268 triangles and 118,127,448 bytes across 16 meshes, versus initial coder estimate around44MB. Browser reload became unresponsive; concurrent arch/player/fence work and simultaneous browser control prevent attributing all observed slowdown to one change.
- Resulting state / acceptance: REQUEST CHANGES until frontage coverage, bounded detail cost and fresh browser play are verified.
- Remaining work and handoff: coder restricts deep detail to proven fronts and reports actual counts; tester checks documented setback entrances, repeats CI and fresh visual/performance route; evaluator issues final decision only after evidence.
