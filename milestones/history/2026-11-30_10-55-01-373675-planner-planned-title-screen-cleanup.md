# Planned the title screen cleanup

- Local timestamp / acting role / milestone: 2026-11-30T10:55:01.373675-05:00 / planner / title screen
- Requested scope: Use a blank loading background, remove the marked title content, add a purple Jump in button, and replace the title N with the supplied torch image.
- Starting repository state: Clean working tree at 62e1e5a. The title shows a translucent gradient throughout loading, plus introductory text and two menu buttons after loading.
- Work performed / changed files: Inspected index.html, src/main.js, src/style.css, and src/responsive.css. No application files changed.
- Decisions: Use the existing loading element’s visibility for the solid background. Keep game settings available through Help. The orchestrator folded the later footer, header and logo requests into the plan after the planner’s report. Keep the map and model credits available while playing.
- Checks and evidence: Identified the success and error paths, the title customization button’s click listener, the dialog styles that share the eyebrow and primary classes, and the supplied 250 × 244 PNG.
- Resulting state / acceptance: Plan accepted for implementation.
- Remaining work and handoff: Update the title markup, styles and handlers. Check loading, ready, and game states in Chrome.
