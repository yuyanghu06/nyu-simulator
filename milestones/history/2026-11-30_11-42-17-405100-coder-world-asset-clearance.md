# Fitted collision to the animated character and solid assets

- Local timestamp / acting role / milestone: 2026-11-30 11:42:17.405100 EST / coder / character collision walkthrough
- Requested scope: Fix intersections discovered at mapped and modeled objects.
- Starting repository state: A larger animated character crossed narrow or missing obstacle outlines. The arch path had an unsupported cutout, and Bobst's visible fitted façade exceeded its saved outline.
- Work performed / changed files: Registered height-based fixtures, characters, vegetation and Bobst detail. Fixed Gould Plaza walking surfaces, arch paving and destination arrivals. Added crown collision after independent jump repros.
- Decisions: Keep low foliage clear overhead and require support for map travel. Keep birds, spray and small grass decorative.
- Checks and evidence: The old arrivals and fixture checks now test the full character on real surfaces. The two arch lanes and the raised plaza remain usable.
- Resulting state / acceptance: Code and data changes integrated in the local game.
- Remaining work and handoff: Retest the browser routes and sample the actual rendered models.
