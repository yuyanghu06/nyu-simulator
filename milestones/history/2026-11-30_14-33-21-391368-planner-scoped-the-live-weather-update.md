# Scoped the live weather update

- Local timestamp / acting role / milestone: 2026-11-30T14:33:21.391368-05:00 / planner / campus visual polish
- Requested scope: Add basic live weather and additional visual polish before the requested push.
- Starting repository state: The independent park-polish check and review passed.
- Work performed / changed files: Traced the Jump in, frame, atmosphere and fountain hooks. Specified independent tests for weather codes, refresh, display and failure.
- Decisions: Request only the fixed-campus weather code. Keep the existing clock, add one precipitation drawing batch when needed, and reflect actual sky colors in the fountain.
- Checks and evidence: Open-Meteo current weather has a 15-minute interval and accepts the current browser origin.
- Resulting state / acceptance: Weather modules, integration, and independent tests assigned.
- Remaining work and handoff: Run the normal browser entry point with all weather states and verify the public API before release.
