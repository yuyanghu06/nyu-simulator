# Selected a small increase in the gap beside speakers

- Local timestamp / acting role / milestone: 2026-11-30T13:45:00.857982-05:00 / planner / floating encounter text
- Requested scope: Add a little horizontal space between each speaker and the text.
- Starting repository state: Local prompts and speech share one camera-based position with 8 px of added screen spacing.
- Work performed / changed files: Traced the shared position in src/main.js and located previous desktop and phone Chrome measurements.
- Decisions: Add 8 px to the existing screen gap for both prompt and speech.
- Checks and evidence: The previous desktop Pigeon Man text started at x=695.89 and the 390 px phone text started at x=232.72. The new phone text should still have about 137 px of width at that arrival.
- Resulting state / acceptance: Orchestrator accepted the one-line change.
- Remaining work and handoff: Implement and verify the spacing and phone fit in Chrome.
