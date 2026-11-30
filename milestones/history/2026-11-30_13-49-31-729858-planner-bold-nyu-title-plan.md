# Scoped the NYU title weight

- Local timestamp / acting role / milestone: 2026-11-30T13:49:31.729858-05:00 / planner / title screen
- Requested scope: Make NYU bolder in the centered simulator title.
- Starting repository state: The title uses Manrope at weight 500, with a separate 300-weight span around SIMULATOR.
- Work performed / changed files: Traced the title markup, style rule and responsive layout.
- Decisions: Use the existing Manrope weight 700 for the heading.
- Checks and evidence: The font import already includes 700, and mobile wrapping targets the existing span.
- Resulting state / acceptance: Plan accepted for the one-line change.
- Remaining work and handoff: Verify the title on desktop and mobile.
