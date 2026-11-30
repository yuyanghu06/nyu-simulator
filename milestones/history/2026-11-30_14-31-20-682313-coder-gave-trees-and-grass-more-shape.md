# Gave trees and grass more shape

- Local timestamp / acting role / milestone: 2026-11-30T14:31:20.682313-05:00 / coder / campus visual polish
- Requested scope: Vary the block trees and add movement and detail at the lawn edges.
- Starting repository state: The same crown shape repeated across mapped trees, and the grass patches were static.
- Work performed / changed files: Added three crown profiles and leaf gradients in src/foliage.js. Added short verge tufts and rooted breeze in src/park-grass.js and wired the breeze in src/main.js.
- Decisions: Keep box collision, original tree centers, and existing drawing batches. Honor reduced motion.
- Checks and evidence: All 58 tests passed. The park still draws tree families and grass in the same batches.
- Resulting state / acceptance: Vegetation complete for independent review.
- Remaining work and handoff: Verify the browser shader, moving tips, and routes.
