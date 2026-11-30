# Individual surrounding building verification

Status: PASS after the eastern townhouse correction and repeat browser check. Independent evaluation is handled separately by the evaluator.

The tested flow is: load the saved campus models, fit building detail to their actual wall polygons, enter the world, then walk and turn beside those buildings. Details are inspected from normal walking height.

## Browser evidence

Chrome checked the development preview on port 5177, then the production build on port 4177. The latter avoids page reloads caused by other ongoing source edits.

| Location and route | Observed result | Local evidence |
| --- | --- | --- |
| North curb from arch, first person, about `(19, 0.02, -71.55)` looking north | Long terrace now has projecting sills, layered window heads, modeled sash, paneled doors/transoms, belt trim and a layered cornice. Side view makes their depth visible. | `artifacts/neighborhood-final-north.png` |
| Western north homes, reached through Rent Is Due Matcha then walked sideways along the curb | Adjacent homes visibly differ: green, navy and brown doors; simple or ornamented window heads; window boxes; different window divisions and trim. | `artifacts/neighborhood-adjacent-townhouses.png`, `artifacts/neighborhood-west-townhouse-close.png` |
| West-side intersection near the north matcha cart | Shops have framed display glass and green awnings. The apartment above has projecting black escape platforms, railings and ladders. | `artifacts/neighborhood-west-shops-fire-escape.png` |
| Judson from park-side path, about `(-35.05, 0.71, 50.24)` looking southwest | Stone surrounds project around the colored church windows; adjacent buildings retain distinct mapped heights and masonry colors. | `artifacts/neighborhood-judson.png` |
| Street northeast of Courant, about `(146.63, 0.02, 197.05)` looking northeast | A brown apartment has modeled window trim and an escape ladder/platforms beside the preserved campus treatment. Walked from the raised plaza down to street level. | `artifacts/neighborhood-south-east-street.png` |
| Eastern north terrace, repeated near `(131.79, 0.02, 3.46)` looking north, then walked closer to `(134.05, 0.20, -2.67)` | Corrected: the former floating wall bases now meet the mapped paving; adjacent homes have modeled window surrounds, distinct paneled doors/transoms, window boxes and belt trim. The repeat view shows the complete ground floor across the terrace. | `artifacts/neighborhood-east-final.png`; earlier finding retained as `artifacts/neighborhood-east-frontage-finding.png` |

Map selection/travel, first/third-person switching, keyboard walking/sideways movement and turning worked during these routes. Movement stopped at building footprints. Browser control required selecting the correct Chrome tab because other checks were using the same browser. No viewport override was applied.

The local app produced no application warnings or errors during the finished routes. The production-preview log contained one error from an unrelated Chrome extension's redirect handler; its source was a `chrome-extension://` URL.

## Performance

The first baseline, before other simultaneous browser work, showed 60 frames per second. During concurrent work, a matched comparison in the same active Chrome tab showed **21 fps in both versions** at the same north curb view: public release `(19, 0.02, -71.85)` had 58 draw calls; new local version `(19, 0.02, -71.55)` had 64. The public comparison is saved in `artifacts/neighborhood-public-baseline-north.png`.

After shared load settled, the western walking routes showed 46–54 fps. The first eastern approach reached 60 fps; the final corrected eastern repeat showed 46 fps and 52 fps when closer. Judson showed about 40 fps, and the southern street showed 50 fps. These are observations from this Mac under changing shared load, not a general performance guarantee. The matched comparison did not show a measurable slowdown.

## Automated checks

`npm run ci` passed formatting, all **34 tests**, and the production build. Vite reported the existing warning about the main JavaScript chunk exceeding 500 kB.

Five neighborhood checks in `tests/neighborhood.test.js` verify the following against the loaded real map:

- The added 3D trim mesh stays within 1.2 m of the mapped building block, has finite coordinates, and is batched once per tile. The original flat surface/window checks retain their strict 0.2 m bounds and sampled wall attachment. Grounded masonry and its ground-floor openings are separate meshes with their own strict geometry checks.
- Every modeled doorway has an actual mapped wall behind it, actual modeled door geometry, and an open, same-height paved approach. Only a matching, recorded low-threshold townhouse setback can use the verified 4 or 5 m sidewalk distance.
- Raised doors have actual solid step geometry beneath their threshold, checked with a downward ray against the rendered mesh. Step collision polygons block walking and their outer edges meet actual mapped sidewalk.
- Known eastern houses have actual masonry strips joining their original wall bases to verified sidewalk height. Their generated vertices stay inside the original wall plane and side edges; rays verify contact with both the source wall and the added strip. The required 1 and 3 Washington Square North houses are included.
- Rendered atlas doors still correspond to reported doors and sit near their actual sidewalk. The old check was moved from `simulator.test.js` to the neighborhood file so each JavaScript file remains below 500 lines.

## Limits

Building details are architectural approximations; the checks do not establish surveyed accuracy at every address. Mobile hardware and other browsers were not tested. Nothing was published during this pass. The eastern frontage finding was resolved and checked in the final production preview. The final build contains JavaScript `index-DCZAF-61.js` (855.82 kB before compression).

## Findings resolved during this pass

- The initial long north terrace only changed its window art because its sidewalk was farther than the old frontage check allowed. It now has verified setback frontage and modeled trim and doors.
- Raised doors initially lacked steps in some places. A door now gets a raised threshold only when both real step pieces fit on verified paving; the tests ray-check the actual modeled steps.
- One proposed door faced paving outside the playable world edge. The builder now rejects entries without a same-height, unblocked approach inside the playable map.
- Eastern source house walls started above the real sidewalk. Separate original-color masonry completes those exact wall planes down to verified paving. New openings use the completed wall; the original upper walls and footprints remain in place.
