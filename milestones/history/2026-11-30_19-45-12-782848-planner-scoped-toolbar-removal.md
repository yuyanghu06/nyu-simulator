# Scoped removal of the bottom-left toolbar

- Local timestamp / acting role / milestone: 2026-11-30T19:45:12.782848-05:00 / planner / bottom-left toolbar removal
- Requested scope: Remove the entire toolbar shown in the screenshot and push the update.
- Starting repository state: The local branch had the accepted Citi Bike feature. The GitHub main branch was still at c4682b4.
- Work performed / changed files: Identified the always-visible toolbar, including the Tag button that only shows when another player is online. Listed the keyboard, touch and activity controls that live separately.
- Decisions: Remove the toolbar HTML, its styling and button wiring. Keep keyboard shortcuts, phone bike actions, and the panels that appear during an activity.
- Checks and evidence: The pictured controls belong to a single game-tools element. View, Route, Settings and Tag have existing keyboard shortcuts. Bike pickup and dismount have separate phone buttons.
- Resulting state / acceptance: Scope is ready for implementation.
- Remaining work and handoff: Verify the toolbar is gone during play and that keyboard and phone bike controls still work. Push the checked commits to GitHub main and check the public game.
