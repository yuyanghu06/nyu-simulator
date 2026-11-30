# Verified the white title and button fade

- Local timestamp / acting role / milestone: 2026-11-30T10:59:32.524434-05:00 / tester / title screen
- Requested scope: Check the white loading and ready title, button fade-in, and game entry.
- Starting repository state: The white background and 350 ms button fade-in were implemented. Game entry still used a cut.
- Work performed / changed files: Ran npm run ci and opened the local app in an isolated Chrome. Held one campus asset to capture actual loading, released it and observed the button, then played and returned to the title.
- Decisions: Test at the existing local preview. Save screenshots in the ignored artifacts folder.
- Checks and evidence: All 12 tests, Prettier, and build passed with the existing large-bundle warning. Screenshots title-loading.png, title-ready.png and title-game.png show the white loading and ready backgrounds, torch, purple button and game. Chrome sampled button opacity 0.078, 0.153 and then 1. The ready title showed one button. Help and Back to title worked. The supplied PNG matches byte-for-byte.
- Resulting state / acceptance: White title and button fade-in passed. The user added a fade-out on entry while testing was in progress.
- Remaining work and handoff: Implement the fade-out and test real game entry again.
