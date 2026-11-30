# Street-level verification

**Result:** PASS. Checked the final local build in Chrome and ran the behavior suite against the campus models.

- The first-person arch approach shows paving joints, tree bark, benches, globe lamps, and planting along the open path. Walking changed the player's Z coordinate from −23.00 to −26.06 meters at the arch and moved the player approximately 4.5 meters toward the fountain. The fountain spray, paving, and surrounding park were visible from that approach.
- Map travel placed the player at clear approaches for both matcha carts. Rent Is Due's arrival was on park paving, and Ceremonial Chaos's arrival was on the sidewalk beside the painted crossing and curb ramp. Both dialogs opened with their respective $14 and $12 prices.
- Gould Plaza loaded at a ground height of 3.32 meters. Blue hour visibly changed the lighting and the Finance Circle remained visible and available to talk.
- No Chrome console warnings or errors appeared. The in-game meter showed 59–60 frames per second during the sampled walk and up to 60 after changing locations and light. The immediate post-load sample was 44. Steady drawing counts in the sampled viewpoints ranged from 99 to 734 at 1920 × 785. These are spot checks in one browser on this machine.

The three additional automated checks compare triangle-index elevations with a direct ray cast against loaded meshes, verify furniture collision while keeping landmark and character arrivals clear, and check stripe heights against the mapped road and crossing surfaces. Both matcha arrivals are checked for clear pavement. The existing movement, building collision, landmark arrival, dialogue, and pigeon tests also pass. `npm test` passed all eight checks.

Ignored local browser evidence is in `artifacts/street-test-arch.png`, `artifacts/street-test-fountain.png`, `artifacts/street-test-crosswalk.png`, and `artifacts/street-test-dusk.png`. This focused pass did not repeat mobile or cross-browser testing.

After the last grass texture and pigeon shadow fixes, the orchestrator reloaded Chrome, traveled to Pigeon Man and summoned the flock. The birds remained visible in flight and the console stayed clear. Final formatting, eight behavior tests and the production build passed. The final park image is in `artifacts/street-after-flock.png`.
