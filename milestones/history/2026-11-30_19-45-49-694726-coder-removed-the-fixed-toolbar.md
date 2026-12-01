# Removed the bottom-left toolbar

- Local timestamp / acting role / milestone: 2026-11-30T19:45:49.694726-05:00 / coder / bottom-left toolbar removal
- Requested scope: Remove the whole fixed toolbar shown in the screenshot.
- Starting repository state: The toolbar included cycling, view, route, settings and multiplayer tag buttons.
- Work performed / changed files: Deleted the toolbar in index.html, its styles from src/play-ui.css, and its button code from src/main.js and src/play-hud.js. Updated the keyboard directions in README.md.
- Decisions: Keep the keyboard actions, mobile biking, title Customize, and the activity panels for route and tag. The removed toolbar's own click shortcuts are gone.
- Checks and evidence: All 73 tests, formatting, and the production build passed. A source scan found no references to the removed elements.
- Resulting state / acceptance: Toolbar removal is ready for the independent browser check.
- Remaining work and handoff: Verify desktop and phone controls and the live update.
