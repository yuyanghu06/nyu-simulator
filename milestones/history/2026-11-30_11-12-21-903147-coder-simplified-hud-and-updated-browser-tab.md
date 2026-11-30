# Simplified the HUD and updated the browser tab

- Local timestamp / acting role / milestone: 2026-11-30T11:12:21.903147-05:00 / coder / campus HUD and lighting
- Requested scope: Implement the marked HUD removals, borderless minimap, walking camera, exact tab title and rounded torch favicon.
- Starting repository state: The title release was live. The in-game HUD had walk and flight controls, a framed minimap, a location plate and manual time controls.
- Work performed / changed files: Updated the HTML, HUD and dialog styles, game handlers, player controls, existing walking test and README. Added public/nyu-favicon.svg with the supplied PNG inside a rounded clip.
- Decisions: Use the existing over-the-shoulder camera. Keep the compass, interaction prompts, touch controls, game credits and the minimap links. On desktop H and Escape still open settings.
- Checks and evidence: Three focused walking, ground and collision/camera tests passed. Focused Prettier, syntax and diff checks passed. The favicon clip and byte-for-byte PNG were checked.
- Resulting state / acceptance: HUD and tab changes are implemented. Browser checks and final lighting integration are pending.
- Remaining work and handoff: Connect the solar clock and night fixtures and verify the combined scene.
