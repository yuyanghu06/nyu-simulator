# Stanford movement reference

- Local timestamp / acting role / milestone: 2026-11-30T11:02:29.083554-05:00 / researcher / player-movement.
- Requested scope: Stanford movement feel, animated idle/smooth transitions, existing voxel look, automatic captured mouse steering.
- Starting repository state: player source at baseline; unrelated neighborhood/arch implementation active in other chats.
- Work performed / changed files: Read-only review of the live Stanford Simulator in Chrome; W/A camera-relative travel, body faces travel and retains heading at rest; separate airborne pose and stable low-center framing. Official Three.js FPS example (MIT, existing Three.js dependency) informs time-based easing; ecctrl (MIT, React Three Fiber/Rapier) would add unnecessary dependencies. No reference source/assets copied.
- Decisions: Exact acceleration/turn/cadence constants unmeasured; public source HTTP requests returned403. Live observations sufficient for bounded original implementation.
- Checks and evidence: live https://stanfordsimulator.com/ and src/player.js/main.js/characters.js audit; implementation and acceptance tests pending.
- Resulting state / acceptance: research and plan accepted for implementation; no exact animation-clone claim.
- Remaining work and handoff: coder implements; independent tester checks live controls and behavior; independent evaluator reviews. Keep work local.
