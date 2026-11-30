# Planned the walking HUD and browser tab

- Local timestamp / acting role / milestone: 2026-11-30T11:08:39.317219-05:00 / planner / campus HUD and lighting
- Requested scope: Remove the marked interface panels, make the map borderless, keep only the walking camera, and use the requested browser title and rounded torch icon.
- Starting repository state: Title screen update is live on b7b1f1e. Gameplay still has location, mode, hint and top-right controls.
- Work performed / changed files: Inspected the HUD, settings, shortcuts, player controller and tests. The orchestrator added the later favicon and title requests to the planned files.
- Decisions: Keep the default over-the-shoulder walking camera and map on click or M. Keep compass, touch movement, credits, and desktop Help through H or Escape. Remove manual lighting, flying, and first-person paths.
- Checks and evidence: Identified the shared title transition and existing movement and collision test to preserve. Lighting research proceeds separately.
- Resulting state / acceptance: HUD and browser tab plan accepted.
- Remaining work and handoff: Implement HUD and tab changes while the lighting plan is finalized.
