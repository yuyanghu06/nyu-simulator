# Planned side prompts and streamed speech

- Local timestamp / acting role / milestone: 2026-11-30T13:38:14.052208-05:00 / planner / floating encounter text
- Requested scope: Place interaction prompts on the viewer's right of each character. After interaction, replace the prompt with the existing dialogue, gradually revealed in the same spot.
- Starting repository state: White texts replaced the six sign boards and seven action cards, but the action text was under the title and the conversation still opened a popup.
- Work performed / changed files: Reviewed face positions, perspective, the existing conversation popup, and the narrow touch layout. Identified the visible customer as the anchor at both cafés.
- Decisions: Keep titles above the scenes, project the speaker's position through the game camera for the side text, and keep the game controls active. Restore the nearby prompt after the spoken line has been visible long enough to read or clear the line on departure.
- Checks and evidence: Existing scene results provide the same title and speech; the pigeon interaction already calls the flock there. A separate screen text element can wrap safely.
- Resulting state / acceptance: Orchestrator approved the bounded update.
- Remaining work and handoff: Implement the revised placement and speech, then check desktop and narrow phone play in Chrome.
