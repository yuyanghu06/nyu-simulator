# Planned the sunset lights and sky

- Local timestamp / acting role / milestone: 2026-11-30T11:10:01.474920-05:00 / planner / campus HUD and lighting
- Requested scope: Use the actual campus sun direction and sunset. Add warm street and window light and selected colored LEDs in the style of the image.
- Starting repository state: Research verified a maintained solar calculation package. The current street lenses use constant daytime emission and the context windows have a single texture atlas.
- Work performed / changed files: Inspected atmosphere, street fixtures, context façade glazing and named building mesh details. Established a shared clock and night-light API for integration.
- Decisions: Use estimated solar elevation to blend the existing daytime look into warm dusk and deep navy night. Switch fixtures at actual sunset and back off at sunrise. Keep window lighting in the existing façade batches, use soft ground light under street fixtures and place a few colored strips on actual building surfaces. Reuse the existing sun shadow map and skip per-fixture shadow lights.
- Checks and evidence: The plan fits the generated geometry rather than changing collision or daytime paint. Browser checks must compare day, before and after sunset, and night, and show the light switching in an open game.
- Resulting state / acceptance: Lighting plan accepted.
- Remaining work and handoff: Implement the solar clock and visual lights on separate files, then connect both through main.js.
