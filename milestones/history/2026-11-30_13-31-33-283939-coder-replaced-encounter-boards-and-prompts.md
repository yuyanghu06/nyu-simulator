# Replaced encounter boards and prompts

- Local timestamp / acting role / milestone: 2026-11-30T13:31:33.283939-05:00 / coder / floating encounter text
- Requested scope: Replace encounter boards and action cards with floating white text.
- Starting repository state: Main at aff5d09 with local changes, including the completed lawn fence and popup edits.
- Work performed / changed files: Removed the HUD card from index.html, main.js, hud.css and responsive.css. Converted six boards and seven prompts to camera-facing text in scene-props.js and street-scenes.js. Updated the Finance Circle obstacle assertion in asset-collision.test.js.
- Decisions: Keep the existing sign wording, show one nearby prompt, and use the visible Interact button in the touch instructions. Keep the text above the encounter with a small shadow for contrast.
- Checks and evidence: npm run ci passed formatting, all 55 tests and the Vite build. Git whitespace check passed.
- Resulting state / acceptance: Local implementation ready for the independent browser walkthrough.
- Remaining work and handoff: Verify text placement and camera facing at the encounter locations and check the existing actions.
