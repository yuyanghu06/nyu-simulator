# Built longer hair and styled the Female avatar

- Local timestamp / acting role / milestone: 2026-11-30T19:41:56.356643-05:00 / coder / female avatar
- Requested scope: Make the female hairstyle clear from every angle and recolor every visible piece.
- Starting repository state: The shorter shoulder cut had separate dark side locks and ended around the hoodie.
- Work performed / changed files: Added the swept, faceted locks and upper-back drape in src/character-hair.js. Integrated all hair pieces, the gold clip and stud, and the softer face in src/character-face.js.
- Decisions: Use the same existing material update and avatar controls for the preview, playable avatar and other players. Attach the cut to the moving upper body.
- Checks and evidence: Four-angle standalone Chrome captures of dark and blond at artifacts/female-avatar-styling/coder/updated.png and blond.png. Focused geometry and color assertions, the three remote-player tests, formatting and git diff --check passed.
- Resulting state / acceptance: Candidate ready for independent checks in the standard game.
- Remaining work and handoff: Verify actual Customize, browser storage, active gameplay, phone layout and final repository checks.
