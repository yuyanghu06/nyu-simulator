# Checked Chrome memory and map buffers

- Local timestamp / acting role / milestone: 2026-11-30T14:00:51.515092-05:00 / researcher / campus memory
- Requested scope: Find reliable browser memory readings and isolate why clipped geometry retains memory.
- Starting repository state: Original and isolated checkouts share d4d4d84. Street packing is in progress in the original checkout.
- Work performed / changed files: Researcher verified Chrome DevTools Protocol backing-storage and heap fields, parsed the released streets GLB, and inspected Three.js asset ownership.
- Decisions: Keep browser memory readings separate and preserve CPU arrays that rendering, context restore, or game logic still needs.
- Checks and evidence: Chrome Runtime.getHeapUsage reports heap and backing storage, and HeapProfiler.collectGarbage makes the comparison more consistent. The streets had 135,714 retained vertices out of 712,479. The in-progress street pack already reduces the export from 17,107,188 bytes to 1,865,308 bytes.
- Resulting state / acceptance: Research complete. Use Chrome heap and backing storage for the comparison and leave the existing street pack to its owning task.
- Remaining work and handoff: Check other large allocations and prioritize changes with unchanged geometry.
