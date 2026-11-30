# Faded the white title into the campus

- Local timestamp / acting role / milestone: 2026-11-30T10:59:54.646410-05:00 / coder / title screen
- Requested scope: Fade the white title away after clicking Jump in to reveal the actual campus.
- Starting repository state: The title and button fade-in were verified. Game entry previously hid the title immediately.
- Work performed / changed files: Updated src/main.js to place the camera in the player view, fade the title away for 500 ms, then show the HUD and activate controls. Updated src/info.md with the new entry behavior.
- Decisions: Keep gameplay controls inactive during the fade. Skip the animation if reduced motion is enabled. Clear the finished animation after hiding the title so it returns opaque.
- Checks and evidence: Focused Prettier, JavaScript syntax and git diff --check passed. Separately, the tester confirmed the earlier white ready title and button at 390 × 844 and that the button animation is skipped with reduced motion.
- Resulting state / acceptance: The click transition is implemented. Independent browser verification is in progress.
- Remaining work and handoff: Verify a real click reveals the campus progressively and Back to title and re-entry work. Run final CI and review.
