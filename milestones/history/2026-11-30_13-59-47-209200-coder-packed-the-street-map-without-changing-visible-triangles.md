# Packed the street map without changing visible triangles

- Local timestamp / acting role / milestone: 2026-11-30T13:59:47.209200-05:00 / coder / street continuity
- Requested scope: Reduce the size and startup work of the street model after the geometry repair.
- Starting repository state: The old GLB contained 17,107,188 bytes. The loader downloaded and decoded the whole city section before cutting unused triangles.
- Work performed / changed files: Added a deterministic offline packer and applied it to the source street file. The loader now uses the prepared asset directly.
- Decisions: Reuse original positions, normals, materials and triangle order. Write exact shared vertices once.
- Checks and evidence: The packed file is 1,865,308 bytes. Three.js decoder proof compared all 46,923 retained triangles. Roughly 222,000 pixels sampled from two static matched screenshot regions had no change above two color levels.
- Resulting state / acceptance: Geometry-equivalent packed asset integrated.
- Remaining work and handoff: Measure full game loading and frame timing after the final Fifth Avenue appearance check.
