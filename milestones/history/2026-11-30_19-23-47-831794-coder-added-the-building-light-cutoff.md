# Added the building light cutoff

- Local timestamp / acting role / milestone: 2026-11-30T19:23:47.831794-05:00 / coder / avatar and building lights
- Requested scope: Light the eight detailed NYU models at dusk and apply the 10 p.m. cutoff to NYU buildings except Bobst.
- Starting repository state: The eight models needed window emission and the first Chrome pass exposed wrongly glowing masonry.
- Work performed / changed files: Added glass-only lighting, separate material batches for NYU map windows, and an evening schedule. Cleared window emission on the two masonry foundations.
- Decisions: Reuse the same map window textures. Leave the walkway, street and park fixtures on the outdoor light schedule.
- Checks and evidence: Focused tests passed. Chrome captured both sides of 10 p.m. and confirmed Tisch Hall upper windows, part of the Stern asset, went dark with the lobby.
- Resulting state / acceptance: Building schedule and foundation correction are implemented.
- Remaining work and handoff: Run the combined checks and push after independent acceptance.
