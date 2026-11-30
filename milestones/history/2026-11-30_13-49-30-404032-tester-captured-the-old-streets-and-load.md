# Captured the earlier streets and load time

- Local timestamp / acting role / milestone: 2026-11-30T13:49:30.404032-05:00 / tester / street continuity
- Requested scope: Measure the unmodified game before changing the maps or reducing asset size.
- Starting repository state: The baseline was frozen from the public-code version at 43c598c.
- Work performed / changed files: Captured the old north edge and normal park views and measured a cold page load plus settled and moving frame timing in a fresh Chrome session.
- Decisions: Repeat at 1440×900, device scale 1 and fixed noon on the same Mac.
- Checks and evidence: Cold load transferred 21,570,129 bytes and showed Jump in in 3.866 seconds. The single street GLB supplied 17,107,188 raw bytes. North Fifth and Fountain held about 60 fps.
- Resulting state / acceptance: Independent baseline captured.
- Remaining work and handoff: Compare the finished build on the same route and inspect matched pictures.
