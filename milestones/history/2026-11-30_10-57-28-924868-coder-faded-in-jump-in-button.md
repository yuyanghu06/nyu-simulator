# Added a fade to Jump in

- Local timestamp / acting role / milestone: 2026-11-30T10:57:28.924868-05:00 / coder / title screen
- Requested scope: Fade the Jump in button into view once loading finishes.
- Starting repository state: The white loading and ready states were implemented. Jump in appeared immediately at full opacity.
- Work performed / changed files: Added a 350 ms ease-out fade to src/style.css and noted the timing in src/info.md.
- Decisions: The button becomes available as soon as loading completes. Use the fade when the browser permits motion. The fade also runs when returning from the game to the title.
- Checks and evidence: Focused Prettier and git diff --check passed. Inspected the opacity animation and reduced-motion rule.
- Resulting state / acceptance: The fade is implemented. Independent browser checks are in progress.
- Remaining work and handoff: Observe both white states and the button fade, then confirm Jump in and Back to title work.
