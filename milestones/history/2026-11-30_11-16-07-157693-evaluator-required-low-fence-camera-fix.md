# Required a low-fence camera correction

- Local timestamp / acting role / milestone: 2026-11-30T11:16:07.157693-05:00 / evaluator, serialized by orchestrator / park lawn fences
- Requested scope: Finish arch modeling and fitted lawn fences without breaking ordinary walking and camera use.
- Starting repository state: Seven focused checks, all 32 combined tests, build, arch appearance, fence alignment, routes and encounters passed. Tester documented a close-camera problem beside fences.
- Work performed / changed files: Evaluator independently reviewed code, actual screenshots and final evidence. No production files changed in this review.
- Decisions: REQUEST CHANGES. Existing camera collision checks treat every ground-level obstacle as a tall wall. Adding about 971 m of low fences makes that existing rule a new common regression: at the arch approach the camera is pushed into the avatar's head. This is a required camera-motion fix within the requested pass, not optional extra scope. Keep fences blocking walking and distinguish them from obstacles that must stop the camera.
- Checks and evidence: artifacts/arch/independent-game-arch-fences.jpg shows the large head; docs/arch-verification.md describes repeatable close-camera behavior. player.js camera uses the same 2D obstacle query as feet. Evaluator otherwise accepted arch likeness, lawn placement, passage and encounter access, and independently passed full CI.
- Resulting state / acceptance: Milestones remain open until the regression is fixed and retested. Earlier documentation of the camera limitation does not count as acceptance.
- Remaining work and handoff: Coder owns collision.js and only the relevant camera query in player.js and fence registration in main.js. Preserve other chats' changes. Tester adds a real fence/player camera regression and new browser screenshot; evaluator rechecks afterward.
