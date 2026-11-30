# Planned layered sky and haze

- Local timestamp / acting role / milestone: 2026-11-30T12:57:51.570229-05:00 / planner / campus atmosphere
- Requested scope: Make Washington Square Park feel more atmospheric in the normal player view.
- Starting repository state: The four-building ground-floor edits are present. The default sky is a gradient and the current haze starts at 230 meters.
- Work performed / changed files: Identified the existing atmosphere entry point, the render loop, the sun clock checks, and the browser evidence path.
- Decisions: Add original layered cloud shading in one sky draw. Place cloud shapes in the walking camera's sky band. Build haze on Three.js fog and keep the existing time and lamp controls.
- Checks and evidence: Acceptance covers matched park screenshots, shade and drift, day and night, near and far scenery, walking, turns, travel, narrow viewport and full project checks.
- Resulting state / acceptance: Plan accepted for implementation; independent baseline capture is underway.
- Remaining work and handoff: Implement the sky and lighting, then verify the finished production bundle.
