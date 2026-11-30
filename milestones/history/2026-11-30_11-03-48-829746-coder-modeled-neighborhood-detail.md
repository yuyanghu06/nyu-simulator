# Modeled individual surrounding building detail

- Local timestamp / acting role / milestone: 2026-11-30T11:03:48.829746-05:00 / coder, serialized by orchestrator / individual surrounding buildings
- Requested scope: detailed individualized townhouses and non-NYU buildings.
- Starting repository state: accepted plan and repeated flat surrounding frontages. Separate arch-model work began concurrently and is outside this pass.
- Work performed / changed files: split facade geometry/material helpers; added neighborhood profiles and modeled detail; integrated short stoop obstacles into world.js. Orchestrator updated architecture/data guides and source notes. Existing mapped wall colors and footprints are retained.
- Decisions: 13 explicit townhouse joinery profiles; broader low residential, apartment/shop, modern and church treatment. Concentrate deep window detail on street-facing lower stories and combine geometry into one extra mesh per tile.
- Checks and evidence: coder loaded actual map and reported 3,234 detailed wall sections, 4,245 framed windows, 3,071 cornices, 18 stoops, 307 shop bays and 37 fire escapes. 44,356 modeled boxes combine into per-tile meshes. 242 street doors versus the previous 45. Production build and original tests passed after separating projected geometry checks. Independent final testing remains pending.
- Resulting state / acceptance: implementation available for independent checks; no final acceptance.
- Remaining work and handoff: resolve independently identified raised-door/step mismatch and finish browser appearance, performance and movement checks. Preserve concurrent arch work.
