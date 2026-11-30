# Moved encounter text and removed the conversation popup

- Local timestamp / acting role / milestone: 2026-11-30T13:39:51.955156-05:00 / coder / floating encounter text
- Requested scope: Put each instruction on the viewer's right and reveal the spoken line in the same spot after interaction.
- Starting repository state: White labels were verified overhead, with the prompt below and a separate conversation popup.
- Work performed / changed files: index.html and main.js now display one transparent text element by the projected speaker's head. street-scenes.js identifies speakers. hud.css styles the text and keeps line wrapping stable during reveal. Removed the conversation markup, event handling, and CSS.
- Decisions: Show the existing speech and keep gameplay active. Let the completed line remain for five seconds. Honor the reduced-motion preference and restore the prompt on timeout if still in range.
- Checks and evidence: Prettier, all 57 tests and Git whitespace checks passed. The separate solo Vite build produced index-Ddnd_9F9.js and the usual bundle-size warning.
- Resulting state / acceptance: The local build is available for independent Chrome testing.
- Remaining work and handoff: Check the right placement, reveal, map, gameplay controls, touch interaction and flock.
