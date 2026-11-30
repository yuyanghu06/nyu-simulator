# Christmas tree beneath the arch — verification

Independent tester checks for the November 30, 2026 request to add the holiday tree beneath Washington Square Arch. The detailed arch and fitted lawn fences remain in place. The user is away from the computer, so the final daylight and evening screenshots are ready for direct display in the chat.

## Result

PASS for the tree, its ground support, both walking passages and the existing fence/camera behavior. The final focused tree/arch/fence run passed 10/10 checks in 5.83 seconds. A subsequent stronger encounter search using the current 0.645 m player radius also reached all seven encounters. The orchestrator reported final `npm run ci` passing all 52 project tests, source formatting and the production build (`index-BUGu8P2c.js`).

New checks live in `tests/christmas-tree.test.js`. The passage test in `tests/arch-fences.test.js` now walks both sides of the tree. The tester's changes to `tests/simulator.test.js` are limited to the tree-center and side-passage assertions; other chats' later test changes were preserved. Every owned JavaScript file remains under 500 physical lines.

## Grounding and passage findings resolved

The initial tree run failed before assertions because the exact arch center had no ground sample. An independent grid of the original streets GLB confirmed a broad hole under the monument, with actual paving at approximately Y 0.725 m beside the entrances. The tree was seated at that adjoining paving level, with a small solid support down to the visible terrain underlay at Y −0.13 m.

The newer player movement exposed a second consequence of the same source hole: players fell to the fallback floor at Y 0.16 m, then could not walk up the 0.565 m rise at the northern exit. The tester removed exactly the tree obstacle and repeated both walks. Results were identical with and without the tree, establishing that this was the original missing pavement, not branches blocking the route.

The integrated world now has one paving patch beneath the opening, registered as actual walking ground before the collision sampler is built. Both side passages have continuous paving near Y 0.724–0.725 m. A real simulated player now walks fully through each side without jumping. The tree stand visibly touches the paving; its support sits below that surface.

Evidence is retained locally:

- `artifacts/arch/independent-christmas-tree-tests.txt`: initial missing-ground failure.
- `artifacts/arch/actual-tree-ground-grid.txt`: original map surfaces around the arch.
- `artifacts/arch/tree-walk-baseline.txt`: identical stopped walks with and without the tree.
- `artifacts/arch/independent-tree-final-tests.txt`: final 10/10 focused checks passing.
- `artifacts/arch/current-player-encounter-reachability.txt`: all seven encounters reachable with the current player radius.

## Measured geometry and behavior

The tester inspected 205,824 actual tree vertices, excluding its below-paving support from the tree-height measurement. The evergreen, ornaments and star measure 13.7159996 m above the stand level, matching the chosen 45-foot size. The star's world Y is approximately 14.441 m. Tree vertices stay inside a conservative clear opening beneath the arch's curved stone ceiling, and branches fit within the monument's depth.

The support's actual lower and upper bounds are approximately −0.130 m and 0.725 m. Its bottom matches the actual underlay plane created by the current atmosphere code; its top touches the tree stand without a gap. The integrator's test adjustment for the current lighting setup was preserved.

The tree stops both feet and camera. Both local X −3.2 m and +3.2 m routes remain clear for the current player body size, and simulated players walk completely through them. All loaded landmark arrivals remain usable with the actual body-height query. Fence checks compare arrival blocking before and after fencing, so an existing unrelated Stern blocking state cannot be silently counted as a fence regression. Later project tests now pass as well.

The current player-radius search reaches all seven existing encounters from the arch approach. The low-fence camera regression remains fixed: the camera keeps its normal following distance above a fence, while a tall wall still brings it forward.

## Chrome appearance and playable checks

The tester inspected the actual loaded campus through a temporary built review page. It uses the same world, paving, atmosphere, trees, lamps and lit windows as the game. For comparable screenshots, its daylight and evening buttons use November 30 at noon and 6 p.m. New York time. No production lighting control was changed for these pictures.

Recommended final screenshots:

- `artifacts/arch/christmas-tree-final-daylight.jpg`: the complete decorated tree and star beneath the arch, with open passages and visible paving.
- `artifacts/arch/christmas-tree-final-evening.jpg`: lit spiral bulbs, the star and the actual nighttime lamps/windows.

The tester also entered the normal game through **Jump in** at `http://127.0.0.1:4177/`. The tree rendered with the current over-shoulder camera. Backing against a lawn fence stopped walking at approximately `[19, 0.73, -19.21]` and kept the avatar at a normal viewing size. Walking toward the tree stopped at approximately `[19, 0.72, -43.18]`, outside its solid branches. The paving remained at walking height.

Additional screenshots are `christmas-tree-playable-camera.jpg`, `christmas-tree-near-fence-camera.jpg` and `christmas-tree-player-stop.jpg` under `artifacts/arch/`. The settled near-fence and tree views reported 46 fps during this test session. This is an observation, not a cross-device performance benchmark.

No error attributed to the stable production preview was captured. The reused tab retained earlier development-page errors from a temporarily duplicated paving declaration during concurrent source edits; that duplicate was removed before final tests and captures. The temporary review build was later cleared by the final normal production build, while its screenshots remain available.

## Limits

The evergreen, decorations and stone carvings are original stylized models, not scans. The tree is a static holiday scene. Physical mobile devices and other browsers were not tested in this pass. Final independent evaluation and milestone records are maintained by the orchestrator.

Final independent evaluator decision: ACCEPT. Final combined `npm run ci` passes all 52 tests, source formatting and production build (`index-BUGu8P2c.js`). No required findings remain for this pass.
