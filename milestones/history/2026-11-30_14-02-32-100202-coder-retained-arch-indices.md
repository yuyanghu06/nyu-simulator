# Retained the arch indices

- Local timestamp / acting role / milestone: 2026-11-30T14:02:32.100202-05:00 / coder / campus memory
- Requested scope: Reduce the stone mesh's memory while keeping its colors, shape, and draw order.
- Starting repository state: The arch stone builder expanded indexed primitives into repeated copies of their vertices.
- Work performed / changed files: Changed src/landmarks/arch-kit.js to keep existing primitive indices and add sequential indices only to nonindexed pieces before merging.
- Decisions: Use the same stone material and time-of-day handling. Keep the exact triangle and vertex-attribute order.
- Checks and evidence: The coder matched all 209,338 expanded triangles and raw position, normal, and color bytes. The stone buffers fell from 22,608,504 to 10,542,756 bytes. All 10 arch, fence, and Christmas tree tests and formatting passed.
- Resulting state / acceptance: Retained shared arch vertices and matched all generated triangles in the coder's comparison.
- Remaining work and handoff: Independently compare expanded vertices and verify the browser result.
