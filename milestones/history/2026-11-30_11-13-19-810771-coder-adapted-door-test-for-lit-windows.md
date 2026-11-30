# Adapted the façade check for lit windows

- Local timestamp / acting role / milestone: 2026-11-30T11:13:19.810771-05:00 / coder / campus HUD and lighting
- Requested scope: Keep the existing door checks valid when a door uses a night-capable atlas tile.
- Starting repository state: The existing test identified specific daytime atlas tiles from UVs. The planned window texture now has lit and unlit copies of those tiles.
- Work performed / changed files: Updated the existing door check in tests/simulator.test.js to use the texture dimensions and match the door tile across both halves.
- Decisions: Preserve the door width, ground alignment and count assertions.
- Checks and evidence: Focused door test, Prettier and diff check passed.
- Resulting state / acceptance: The existing test still checks the original doors and accepts their lit variant.
- Remaining work and handoff: Run the full suite against the combined source.
