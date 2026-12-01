# Counted NYU night lights

- Local timestamp / acting role / milestone: 2026-11-30T19:17:21.253929-05:00 / planner / NYU building lights
- Requested scope: Make sure all NYU buildings have lights.
- Starting repository state: The map had lit windows and Tisch Hall had lobby lighting. The dedicated buildings lacked a shared window-light treatment.
- Work performed / changed files: Loaded the campus and audited window texture assignments for all 35 campus-tagged buildings. Checked glass meshes and mixed window colors on the eight dedicated models.
- Decisions: Use the existing clock and illuminate the original glass, including the new courtyard glazing, without adding scattered point lights.
- Checks and evidence: All 35 mapped NYU buildings already have lit panes. Confirmed Tisch Hall lobby and ceiling materials already use the night switch.
- Resulting state / acceptance: The map needs no window changes. The eight dedicated models and their added courtyard glass are the implementation scope.
- Remaining work and handoff: Verify glass-only glow in a browser and test the day to night to day transition.
