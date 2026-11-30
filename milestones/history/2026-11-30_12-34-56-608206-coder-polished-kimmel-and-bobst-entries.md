# Polished the Kimmel and Bobst entrances

- Local timestamp / acting role / milestone: 2026-11-30T12:34:56.608206-05:00 / coder / ground floor polish
- Requested scope: Refine the two approaches on Washington Square South.
- Starting repository state: The old Kimmel doors hung above the sidewalk, and Bobst's glazing lacked human-scale entrance frames.
- Work performed / changed files: Added five bronze-framed Bobst vestibule bays and a wall-mounted library plaque in nyu-facades.js and park-side-entries.js. Built Kimmel's paired purple doors, canopy trim and entry lettering in kimmel.js. Included a short paving strip and exact shallow collision surfaces where the Kimmel model extends beyond the map footprint.
- Decisions: Fit additions to the original bays and existing pavement. Reuse the existing world ground and collision registration.
- Checks and evidence: The coder passed 20 focused checks. Chrome shows the Kimmel apron at y=0.177 m joining the y=0.180 m sidewalk. Walking, sprinting and jumping at both doors leave at least 0.214 m from the nearest avatar vertex to the door hardware. Bobst's plaque and doors were visible in browser close-ups.
- Resulting state / acceptance: Park-side implementation finished. Independent integrated verification remains in progress.
- Remaining work and handoff: Capture the chosen street views from the final combined app.
