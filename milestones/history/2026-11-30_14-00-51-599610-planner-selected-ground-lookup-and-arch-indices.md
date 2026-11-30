# Selected the ground lookup and arch indices

- Local timestamp / acting role / milestone: 2026-11-30T14:00:51.599610-05:00 / planner / campus memory
- Requested scope: Choose focused savings with unchanged slopes, surroundings, and camera views.
- Starting repository state: Chrome baseline recorded. The existing street task owns world.js and the packed street export.
- Work performed / changed files: Measured the generated models and the ground lookup independently. Confirmed the stone builder expands more than half a million vertices from 2,198 indexed pieces.
- Decisions: Keep double precision, ground ordering, and names in a packed lookup. Keep each generated arch piece's original triangle order and numbers, and merge the pieces with indices.
- Checks and evidence: Ground sampling added 18.78 MiB of JavaScript heap in a separate Node reproduction. Keeping the arch indices is expected to save about 11.5 MiB in geometry.
- Resulting state / acceptance: Planned a packed ground lookup and indexed arch geometry. Both changes preserve the existing surfaces.
- Remaining work and handoff: Implement and compare the packed ground results, expanded arch attributes, local browser play, and measured memory.
