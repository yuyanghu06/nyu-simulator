# Verified multiplayer in two Chrome sessions

- Local timestamp / acting role / milestone: 2026-11-30T13:41:51.527017-05:00 / tester / campus multiplayer
- Requested scope: Verify actual entry, peer motion, map travel, reconnect, departure, solo play, and browser credential boundaries.
- Starting repository state: The final live transport and renderer passed focused checks. The configured nyu-sim room is available.
- Work performed / changed files: Ran real Chrome with separate disposable profiles and the live configured Supabase project. Added two focused renderer tests. Compared the built files to credential values in memory and used blank-config and blocked-network game sessions.
- Decisions: Verify actual avatar transforms and screenshots. Hold A’s frame callbacks across B’s late join to test idle/background delivery.
- Checks and evidence: Both browsers showed 2 online. B saw A at the correct off-spawn pose while A’s frame count was unchanged. Walking, facing and jumping replicated in both directions. Map travel matched within 0.17 m, a forced Realtime close rejoined with both avatars, and B leaving removed its avatar and returned A to 1 online. Both blocked-network and blank-config games still walked. Browser secure WebSockets used a publishable key. Build contained only the intended project URL and public key; the exact server secret was absent. CI passed formatting, all 57 tests and the build. See artifacts/multiplayer/two-players-campus.png and the safe browser logs.
- Resulting state / acceptance: Independent two-browser acceptance passed.
- Remaining work and handoff: Independent review of final code and evidence.
