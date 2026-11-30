# Behavior checks

`npm test` runs a small set of meaningful simulator checks with real local GLB
assets and Three.js geometry. It loads the bounded campus, checks usable landmark
arrivals and raised ground, walks/runs/jumps a player, checks wall collision and the
walking camera, talks to all fictional street scenes, and summons/lands pigeons.
`campus-lighting.test.js` checks summer and winter sunrise and sunset switching,
including a sunset on the following UTC day. It also checks that one open scene
can change from daylight to night and back.

The Node fixture supplies a no-op 2D canvas context for signs and foliage textures.
It does not render WebGL and cannot establish visual quality. Actual Chrome checks
and screenshot evidence are recorded in `docs/verification.md`.
