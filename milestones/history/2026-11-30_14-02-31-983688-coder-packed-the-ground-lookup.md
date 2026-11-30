# Packed the ground lookup

- Local timestamp / acting role / milestone: 2026-11-30T14:02:31.983688-05:00 / coder / campus memory
- Requested scope: Reduce the memory kept by the ground-height lookup without changing where the player stands.
- Starting repository state: The old lookup retained corner arrays and triangle objects across the ground grid.
- Work performed / changed files: Changed src/ground-sampler.js to retain Float64 rows with precomputed triangle terms, and numeric offsets in each cell. Transforms read only the corners reached by the triangles.
- Decisions: Preserve double precision, the existing cell grid, original triangle order, equal-height tie behavior, names, and height limits.
- Checks and evidence: The coder matched exact heights and names at 106,458 actual-campus positions. A separate Node sampler measurement showed about 11.5 MB less retained heap and typed storage combined. All 35 focused tests and formatting passed.
- Resulting state / acceptance: Packed the ground lookup and matched the previous sampler in the coder's checks.
- Remaining work and handoff: Verify with the independent ground comparison and Chrome walkthrough.
