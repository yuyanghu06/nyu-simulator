# Planned floating encounter text

- Local timestamp / acting role / milestone: 2026-11-30T13:29:17.977415-05:00 / planner / floating encounter text
- Requested scope: Remove the encounter prompt boxes and boards and show their words in white facing the player.
- Starting repository state: Main at aff5d09 with local fence and settings changes. A shared HUD card shows interaction instructions and six encounter signs use solid panels.
- Work performed / changed files: Traced all six signs to the shared scene prop helper and traced the interaction card to the HUD.
- Decisions: Use camera-facing Three.js text for the existing sign lines and nearby actions. Keep street signs and sidewalk art outside the encounter change.
- Checks and evidence: Inspected the scene builders and collision checks. The Finance Circle sign is its only standalone scene obstacle.
- Resulting state / acceptance: Plan accepted by the orchestrator.
- Remaining work and handoff: Implement the labels and prompts, adjust the affected collision expectation, and verify in Chrome.
