# Found raised doors without steps

- Local timestamp / acting role / milestone: 2026-11-30T11:03:48.830258-05:00 / evaluator, serialized by orchestrator / individual surrounding buildings
- Requested scope: independent review of individualized surrounding architecture.
- Starting repository state: first modeled detail pass and initial passing original tests.
- Work performed / changed files: read-only evaluator inspected rendered mapped-world entrance metadata and source. Orchestrator inspected actual context-facades and neighborhood-detail logic and assigned a coder correction. No evaluator source edits.
- Decisions: a residential door may be raised only when its supporting steps can be built on real mapped paving; otherwise use a modest ground-level threshold. Tests must check visible support rather than subtracting a metadata rise unconditionally.
- Checks and evidence: evaluator found 63 raised entrances, 45 without matching stoops, including 20 and 27 Washington Square North. Source raised every residential entrance 0.4m, while steps required a nonnegative grade and successful sidewalk probe.
- Resulting state / acceptance: REQUEST CHANGES; material entrance placement issue must be corrected.
- Remaining work and handoff: coder ties door rise to actual grounded steps; tester checks all raised rendered doors and continues independent browser checks; evaluator reviews again.
