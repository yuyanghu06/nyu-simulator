# Washington Square Arch and lawn-fence verification

Independent tester checks for the local November 30, 2026 modeling pass. The arch and fences use original geometry; the reference photographs are for comparison only. No publication was tested or requested in this pass.

## Automated checks

`node --test tests/arch-fences.test.js` passes all eight checks in 4.83 seconds after the camera correction. Final output is saved locally in `artifacts/arch/independent-camera-retest.txt`; the earlier seven-check evidence remains in `artifacts/arch/independent-test-final.txt`.

- Measured arch geometry has a maximum width of 17.3228 m and height of 22.4028 m, matching the chosen NYC Parks dimensions. The minimum Y is zero before the existing map placement is applied.
- Rays pass through the opening across X −4 to +4 m at eye height. The center remains open at Y 14 m and closes at 14.4 m. At X 4 m the passage is open at Y 11 m and closed at 12 m, establishing the curved shoulder from actual triangles.
- Fifty-five samples around both visible pier bases agree with the walking obstacles. These compare actual mesh intersections against collision results, rather than checking only recorded dimensions.
- The complete campus loads one replacement arch without requesting the old arch GLB. Its center and direction match the map. The inauguration dedication faces Fifth Avenue; the Washington quotation faces the park. A simulated player walks fully through the passage with the fences and street furniture present.
- All 1,322 fence bays stay inside the park. Actual surface sampling finds lawn on one side and paving or its narrow curb on the other. Their feet match the ground height and every visible fence midpoint stops walking. Fence rods share one instanced mesh.
- All 6,860 saved path samples where the player's entire 0.84 m diameter fits on paving remain open. All campus and encounter arrival points remain open.
- A four-direction walking search from the arch approach reaches all seven encounters from paved positions inside their actual 5 m interaction distance. The search visits 139,259 cells at 0.75 m spacing, smaller than the player's diameter, so it cannot jump across thin fence obstacles.
- An actual generated fence behind the avatar stops backward walking with 0.45689 m clearance while the following camera stays at its normal 4.39648 m horizontal distance. A tall wall still shortens that distance to 0.69944 m. This tests the actual player camera and collision behavior, not only the new query option.

The first fence test assumed every saved path coordinate had room for the full player. Three source path endpoints graze a lawn edge: `[-101.852, 0.8238]`, `[-109.42505, 17.18225]` and `[-15.7747, 65.356]`. The fence correctly stops a player whose body overlaps the lawn there. Surface/collision grids in `artifacts/arch/independent-test-diagnostic.txt` establish this. The corrected test checks the complete player footprint and explicitly confirms an open paved approach within 0.5 m of every such endpoint. The orchestrator and independent evaluator reviewed that correction; no production change was needed.

## Actual Chrome game checks

The tester used the production preview at `http://127.0.0.1:4177/` to avoid repeated development reloads from other active chats.

- Entered the game and used the map to travel to Washington Square Arch. Arrival was `[27, 0.71, -21]` on paving.
- Walked approximately 31 m through the arch approach and passage to its northern threshold, ending at `[17.44, 0.16, -50.88]`. The passage did not block movement. The automated geometry/player check separately establishes a complete exit along the opening's axis.
- Switched between first-person and third-person views, entered flight, moved laterally and descended. The new stone details and low fences render in the real game.
- The settled views reported roughly 19–32 fps while several other simulator/browser checks were open. This is an observed test-session range, not a benchmark attributable to the arch or fences alone.
- The tab log has no warning or error attributed to the production preview. Retained messages from the earlier isolated development review page concern duplicate Three.js imports and a removed soft-shadow option used by that temporary page; these are not production source changes.

Browser screenshots:

- `artifacts/arch/independent-game-lawn-fences.jpg`: the actual game shows fences following the lawn curves.
- `artifacts/arch/independent-game-arch-passage.jpg` and `independent-game-arch-exit.jpg`: actual walking through the passage toward Fifth Avenue.
- `artifacts/arch/independent-model-side.jpg`: independent inspection of side depth, masonry courses and trim.

The first browser pass exposed a real regression: backing against a low fence pulled the third-person camera close enough to show a large head. The evaluator requested a correction. The coder made only fences block feet while allowing the raised following camera to see over them; buildings and other existing obstacles continue to stop the camera.

The tester opened a fresh production-preview tab after the corrected build and repeated the same backward approach. The player stopped at `[19, 0.73, -18.81]` in third-person view, with the full avatar visible at its normal size and the fence beside it. The browser reported 33 fps at that settled view and an empty warnings/errors log. Screenshots `artifacts/arch/independent-camera-default-fixed.jpg` and `artifacts/arch/independent-camera-near-fence-fixed.jpg` establish the correction. The new eighth regression test independently confirms unchanged camera distance above the fence, stopped walking and retained wall blocking.

Automated mouse-capture rotation was not established; the tester used actual movement, map heading changes and flight, then fixed-camera inspection for clear architectural views.

## Reference and whole-park appearance

The tester independently inspected the actual loaded campus through the ignored `artifacts/arch/world-review.html` page, which uses the world loader, atmosphere, pavement textures, street dressing, fictional scenes and fences. Preset camera buttons supply clear architectural views without changing production controls.

- `artifacts/arch/independent-world-south.jpg`: full park-facing arch, smooth opening, trophy panels, curved trim, stone courses and upper cornices, with fitted lawn fences beside the plaza. Recommended arch overview image.
- `artifacts/arch/independent-world-fountain.jpg`: clear foreground fence curves and an unobstructed paved junction leading to the fountain. Recommended fence image.
- `artifacts/arch/independent-world-lawn.jpg`: fences rest on the lawn edge beside a curved path and park building.
- `artifacts/arch/independent-world-overhead.jpg`: park-wide boundary placement; paths, central plaza and entrances remain open.
- Earlier `model-north.jpg` and `model-ceiling.jpg` show the two north sculpture groups and curved coffer ceiling. The north preset in the temporary whole-world review page lands inside a neighboring building; this is a temporary review-camera issue, not a game-model defect.

No substantial shadow artifact appeared in the actual game or whole-campus reference views. Fine, nearly coincident wire bays from overlapping source paving were not visually disruptive at walking distance. The sculptures remain simplified original shapes, not a scan of the real carvings. The arch has 209,342 unique geometry triangles and three model meshes; temporary review-page counters also count shadow rendering.

## Result

PASS for the requested arch model, fitted lawn fences, passage/collision behavior, usable paths and encounter access. Eight independent regression checks pass, and browser evidence confirms visible appearance and placement. The orchestrator separately reported the combined project CI passing all 33 tests after the camera correction, formatting and the production build. Final independent evaluation is recorded by the orchestrator. Physical mobile devices and other browsers were outside this pass.
