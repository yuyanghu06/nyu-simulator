# Ground and street detail

- Local timestamp / acting role / milestone: 2026-11-30T09:51:03.494114-05:00 / coder / street-level-detail.
- Requested scope: flesh out Washington Square Park and the nearby streets for walking-height views.
- Starting repository state: clean local simulator at 5c6b7c1.
- Work performed / changed files: Add pavement, asphalt, grass and bark; map crossing paint; build benches, lamps, ironwork, tree beds and street signs; move the matcha carts onto mapped sidewalks; animate fountain water. Sample terrain by indexed triangles and reuse sunlight shadows between lighting changes.
- Decisions: add world detail at the existing map scale and retain the warm lighting and building models.
- Checks and evidence: First browser review showed textures, furniture and visible moving spray. A vertical curb texture caused streaks and was removed. Independent tests and review are underway.
- Resulting state / acceptance: Integrated and ready for final independent checks.
- Remaining work and handoff: verify routes, coverage, scene interactions, and final build.
