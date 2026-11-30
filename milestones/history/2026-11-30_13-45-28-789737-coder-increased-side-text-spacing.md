# Increased the gap beside the speaker

- Local timestamp / acting role / milestone: 2026-11-30T13:45:28.789737-05:00 / coder / floating encounter text
- Requested scope: Increase horizontal spacing between each person and the prompt or speech.
- Starting repository state: The shared text position added 8 px after projecting the speaker onto the screen.
- Work performed / changed files: Changed the added screen offset in src/main.js from 8 px to 16 px.
- Decisions: Use the same increased gap for prompts and spoken lines.
- Checks and evidence: Git whitespace and formatting checks passed. The isolated Vite build produced index-BX-KjDx0.js.
- Resulting state / acceptance: The local build has 8 px more horizontal space beside each speaker.
- Remaining work and handoff: Confirm exact desktop and phone positions in Chrome.
