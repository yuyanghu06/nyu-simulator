# Compared ways to calculate New York sunlight

- Local timestamp / acting role / milestone: 2026-11-30T11:09:13.009585-05:00 / researcher / campus HUD and lighting
- Requested scope: Find a maintained way to match the actual Washington Square sun and sunset in any browser timezone.
- Starting repository state: The simulator only had manually selected afternoon, golden hour and blue hour presets.
- Work performed / changed files: Compared SunCalc, Astronomy Engine and NOAA formulas. Ran the tagged SunCalc source for the exact campus map coordinates, including summer and winter sunset and a Hawaii process timezone.
- Decisions: Use SunCalc 2.1.4, a dependency-free BSD-2-Clause package. Use sunset and sunrise event instants for lights and use elevation/azimuth for scene lighting. Reuse batched emissive lamp materials and selected lit windows.
- Checks and evidence: At 40.73082° N, 73.99733° W SunCalc returned 20:30:48 EDT on 2026-06-21 and 16:31:44 EST on 2026-12-21. Tests switched at the computed instant. See the [SunCalc tagged source](https://github.com/mourner/suncalc/tree/v2.1.4) and [Three.js material documentation](https://threejs.org/docs/pages/MeshStandardMaterial.html).
- Resulting state / acceptance: Research accepted. Independent validation against the external USNO endpoint was unavailable.
- Remaining work and handoff: Approve the lighting implementation plan and add tests for time and appearance.
