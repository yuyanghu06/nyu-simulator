# Building bases and sidewalks QA

The November 30, 2026 follow-up verified wall-to-ground contact across the
campus and surrounding city. The previous entrance pass checked the thresholds
along the walking lines. This pass also checked the walls beside the doors,
the street-facing sides and the map edges. A low ray tests whether a wall
actually blocks the view a few centimeters above the ground.

## What was repaired

| Area | Cause and repair |
| --- | --- |
| Silver Center | The stone walls started about 1.2 meters above the sidewalk. Extended the masonry within the original footprint, brought the three gold entrance bays down to the pavement, and joined their thresholds to the sidewalk. The door glass is visible from the street. |
| Stern | Some walls used the raised plaza height along the lower street. Fitted support below the street walls and the brick wing, following each original wall plane. |
| Courant | The raised shell left a see-through triangle beside the Mercer entrance and gaps at the lower sidewalks. Fitted matching masonry at the outer edges and the opening next to the entrance. |
| Bobst and Kimmel | Sidewalk tiles stopped short of several base walls and returns. Continued the paving to the walls, including the recessed Bobst arcade and the Kimmel corner. |
| Surrounding buildings | Narrow walls and walls crossing the playable boundary could be skipped. Where the source floor proved the wall should reach the ground, completed the visible spans down to the scene floor. This includes the visible ends of the retained wall triangles past the walking boundary. |
| Global Center, Leslie eLab and Lipton | Checked their street approaches and sampled exterior bases. The tested walls had support. |

[Wall repairs](../artifacts/building-ground-qa/building-wall-repairs.jpg) ·
[Sidewalk repairs](../artifacts/building-ground-qa/paving-repairs.jpg) ·
[Map edge repairs](../artifacts/building-ground-qa/map-edge-repairs.jpg) ·
[Eight dedicated buildings](../artifacts/building-ground-qa/eight-building-views.jpg) ·
[Full-size screenshots](../artifacts/building-ground-qa/building-ground-screenshots.zip)

## Results and coverage

- The city wall scan enumerated **6,666 wall panels** on all **16 map tiles**,
  including all **50 named map profiles**. At 2,484 points with open sidewalk
  access it compared the source wall to the paving. All **1,372** eligible
  raised samples at the 7 cm cutoff had masonry near the ground after repair.
  The equivalent pre-repair survey confirmed eight gaps across seven narrow or
  boundary wall sections. [Before measurements](../artifacts/building-ground-mapped/before.json) · [Final measurements](../artifacts/building-ground-mapped/final.json)
- A separate scan screened all **439 saved building outlines**. It found
  **1,729** locations on 299 outlines with both a visible wall and a valid
  exterior ground sample. Every one of those final points hit masonry within
  14 cm of that ground. The outline inventory includes clipped and partially
  retained shapes. The coverage describes the surveyed exteriors and measured
  points. [Baseline outline scan](../artifacts/building-ground-qa/before-footprints.json) · [Final outline scan](../artifacts/building-ground-qa/final-footprints.json)
- Independent material-aware rays hit walls within 4.5 cm of grade at all 25
  selected locations. Two visible ends beyond the walking boundary also hit
  the new bases at the tested height. All 18 rays across the Silver doors hit
  visible glass. [Independent report and screenshots](../artifacts/building-ground-independent/checks.md)
- All seven building map stops, walking and camera turns worked in desktop
  Chrome. The tester also walked from the park to Lipton Hall. All **54
  project tests**, formatting and the production build passed. [Final browser log](../artifacts/building-ground-independent/final/browser.json) · [Project checks](../artifacts/building-ground-qa/final-ci.log)

The matched photos use fixed camera positions at sidewalk or plaza height.
The park-side comparison spans a separate lighting update in the shared
checkout. The independent production walkthrough was run on a fixed snapshot
of the building changes.
