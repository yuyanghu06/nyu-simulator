# Compared cloud shader approaches

- Local timestamp / acting role / milestone: 2026-11-30T12:57:51.569201-05:00 / researcher / campus atmosphere
- Requested scope: Find a lightweight way to add depth, cloud shapes and drift to the existing camera.
- Starting repository state: The installed Three.js sky was a two-color gradient and the project uses built-in fog.
- Work performed / changed files: Reviewed the installed Three.js r187 Sky addon, the Three.js WebGL example, Drei's cloud particles and Takram's volumetric sky.
- Decisions: Use the single sky draw and projected cloud noise pattern from the Three.js approach. Write original NYU layer shapes and shading with no new packages or imported artwork.
- Checks and evidence: Three.js r187 includes a maintained MIT-licensed implementation in examples/jsm/objects/Sky.js. Drei needs React Three Fiber and sorted transparent particles. Takram needs a more expensive render pipeline.
- Resulting state / acceptance: Research complete.
- Remaining work and handoff: Fit cloud shapes to the visible horizon in the walking camera and test the real scene.
