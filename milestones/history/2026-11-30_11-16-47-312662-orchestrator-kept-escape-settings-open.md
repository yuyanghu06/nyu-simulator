# Kept settings open after pressing Escape

- Local timestamp / acting role / milestone: 2026-11-30T11:16:47.312662-05:00 / orchestrator / campus HUD and lighting
- Requested scope: Fix the browser finding that Escape immediately closes the settings dialog it opens.
- Starting repository state: Chrome passed the new HUD and daylight switching checks. H opened settings, but a native Escape close immediately followed the settings-open handler.
- Work performed / changed files: Prevented Escape’s default action only when opening settings in src/main.js. Updated README to describe the automatic lighting.
- Decisions: Preserve Chrome’s Escape-to-close behavior when a dialog is already open.
- Checks and evidence: Final formatting, all 14 tests, production build and diff check passed. Chrome recheck is underway.
- Resulting state / acceptance: The keyboard fix is implemented and awaiting independent browser confirmation.
- Remaining work and handoff: Confirm Escape opens and closes settings, then complete the remaining map and LEDs checks.
