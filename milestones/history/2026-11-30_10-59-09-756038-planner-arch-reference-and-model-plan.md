# Planned the Washington Square Arch modeling pass

- Local timestamp / acting role / milestone: 2026-11-30T10:59:09.756038-05:00 / planner and orchestrator / Washington Square Arch
- Requested scope: Make the Washington Square Arch look closer to the real monument.
- Starting repository state: Clean working tree; existing building and tree update published. Existing arch was an imported 315-triangle mesh normalized to 20.5 m high.
- Work performed / changed files: Read project records and shared workflow. Read-only planner inspected the source GLB, placement and walking obstacles. Orchestrator compared NYC Parks dimensions and Conservancy/CC0 Wikimedia reference photographs. Created this milestone record.
- Decisions: Build an original procedural Three.js replacement; keep mapped center/orientation and source GLB untouched. Use NYC Parks' listed 73 ft 6 in height (22.4028 m), 56 ft 10 in width (17.3228 m) and 30 ft opening (9.144 m). Common 77 ft height differs from the official artwork table; document the choice. Depth and carved details remain approximations. Include distinct faces, curved moldings, layered cornices, ceiling coffers and original simplified sculpture. Derive pier collision from the new model.
- Checks and evidence: Planner measured visible source model 16.445 ×20.5 ×6.506 m, versus saved footprint19.115 ×6.997 m. Reference sources listed in docs/arch-reference.md. Existing npm dev process already serves port5177; use it without starting a duplicate.
- Resulting state / acceptance: Plan accepted by orchestrator. Implementation assigned exclusively to coder for src/world.js and new arch modules.
- Remaining work and handoff: Implement; independently check visual appearance, passage and pier collision; run formatting/tests/build; obtain evaluator acceptance. Keep this pass local.
