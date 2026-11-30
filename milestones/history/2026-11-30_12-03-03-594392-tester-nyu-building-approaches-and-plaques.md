# Checked NYU building arrivals and walls

- Local timestamp / acting role / milestone: 2026-11-30T12:03:03.594392-05:00 / tester / NYU building audit
- Requested scope: Independently check all eight dedicated building models, every named building arrival and the six configured plaques.
- Starting repository state: The local world loaded all identified building models and facade profiles.
- Work performed / changed files: Exercised seven named arrivals in desktop Chrome, checked movement, and sampled 601 lower wall points across the eight building models. Saved browser and geometry evidence in artifacts/nyu-building-independent/.
- Decisions: Treat collision as a sample of the walls and report the usable route independently of camera clarity.
- Checks and evidence: All sampled points stopped the player. All seven map arrivals allowed walking. The eLab camera moved from 4.4 m to 0.9 m. Four configured plaques rendered with open approaches and the other two could not be placed under the current paving check.
- Resulting state / acceptance: Independent checks complete. The findings describe the existing simulator.
- Remaining work and handoff: Keep the eLab arrival photo and the missing plaque evidence in the audit report.
