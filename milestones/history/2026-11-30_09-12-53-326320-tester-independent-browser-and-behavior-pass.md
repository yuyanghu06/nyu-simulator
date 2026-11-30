# independent-browser-and-behavior-pass

- Local timestamp / acting role / milestone: 2026-11-30T09:12:53.326321-05:00 / tester / nyu-campus-simulator.
- Requested scope: separate local NYU simulator for Washington Square Park and surrounding campus, reference-like trees/warm atmosphere/native building colors and requested fictional street scenes.
- Starting repository state: implemented standalone application under final independent verification.
- Work performed / changed files: Added tests/simulator.test.js and docs/verification.md. Five behavior tests use actual local GLBs, building polygons and player/scene code. Independent Chrome verified walking/running/jumping/drag/first-third-person/flying, arch passage, Bobst collision, map/search/travel, both cafes, chess/finance/pigeon encounters, shirt persistence and daylight.390x844 viewport fits. Nonmodal flock visibly airborne; final console empty.
- Decisions: keep the project local; no speculative extra features or unrelated source/service changes.
- Checks and evidence: final npm run ci and git diff --check pass; docs/verification.md records exact independent browser actions, actual results and local screenshot paths.
- Resulting state / acceptance: PASS. Observed24–29fps; physicaltouch and otherbrowsers untested. Artifacts preserved locally.
- Remaining work and handoff: launch npm run dev from this repository; source fidelity/performance/device limits remain documented rather than claimed solved.
