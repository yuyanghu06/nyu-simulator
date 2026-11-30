# Kimmel, Bobst, Stern and Courant at ground level

The street-level pass focuses on the entrances and lower facades visible
from Washington Square South and Gould Plaza. The photos below guide the
original geometry and lettering made for the simulator. The existing building
massing, upper facades and plaza layout anchor the work.

## Exterior references

- Kimmel's main entrance has framed glass, a projecting canopy and purple
  doors. The architect describes the glass wall as a cable-net structure.
  [Architect's project page](https://www.mendozaarch.com/projects/new-york-university-kimmel-student-center) · [Street-level photo, figure 3](https://archive.nyu.edu/jspui/bitstream/2451/75150/2/artspraxis_volume_12_issue_1.pdf)
- Bobst's sandstone piers step forward from the glazed entrance. The upper
  panels and the doors share the recessed arcade.
  [NYU Libraries exterior](https://guides.nyu.edu/welcome/welcome-to-nyu-libraries) · [Street-level photo, figure 2](https://archive.nyu.edu/jspui/bitstream/2451/75150/2/artspraxis_volume_12_issue_1.pdf)
- The Henry Kaufman Management Center faces Gould Plaza. Reference photos show
  the curved entrance, concrete piers, glazing and lettering beneath the rotunda.
  [NYU Stern directions](https://www.stern.nyu.edu/experience-stern/contact-us/visit-stern) · [Ajay Suresh's plaza photo](https://commons.wikimedia.org/wiki/File:NYU_Stern_School_of_Business_-_Henry_Kaufman_Management_Center_(48072761732).jpg) · [Entrance photo in the university exchange report](https://ug.bm.ust.hk/me/doc/down/ExchangeOutReports/2430/20897930/Q3_R_4laTzTGiC6ylwyX_StudyAbroadReport.pdf)
- Warren Weaver Hall's Mercer Street entrance serves the Courant Institute.
  Its brick and glass exterior sits beside streets and plaza areas at different
  heights. The game uses the saved paving heights for its fitted details.
  [Courant directions](https://cims.nyu.edu/dd16/Location/directions.html) · [NYU entrance and plaza notice](https://cims.nyu.edu/dynamic/news/1482/) · [Mercer Street Plaza landscape architect](https://www.mnlandscape.com/projects/new_york_university_mercer_street_plaza) · [City architectural survey](https://www.nyc.gov/assets/planning/download/pdf/applicants/env-review/soho-noho/07-feis.pdf)

## Baseline

The original browser views show the door panels above the sidewalk at Kimmel,
Bobst's window-height doors, the blank lower wall beneath Stern's curved glass,
and the plain brick at the base of Courant's plaza facade.
[Before screenshots](../artifacts/ground-floor-polish/baseline.jpg)

## In-game changes

| Building | What players see from outside |
| --- | --- |
| Kimmel Center | Two pairs of purple doors at sidewalk height, a continuous apron, canopy ribs and metal edging, glazed upper panels and entrance lettering. |
| Bobst Library | Bronze doors at human scale in five existing sandstone bays, separate panes above and beside them, visible thresholds, and a library plaque fitted to a pier. |
| Stern School of Business | A glazed vestibule beneath the rotunda, concrete columns, a band of narrow windows, curved school lettering and a signed door lintel. |
| Warren Weaver Hall (Courant) | A bronze-framed door assembly, brick surround, building name and Mercer Street address, plus deeper trim on ten existing plaza windows. |

The threshold tops at Kimmel, Stern and Courant cover short gaps in the saved
paving and count as ground under the character. Kimmel's glazing and door
hardware also have collision fitted to their visible positions. The Stern
glass sits just inside the original curved wall line. This keeps the plaza
route and reduces the visible gap between the character and the doors.

[Washington Square South comparison](../artifacts/ground-floor-polish/washington-square-south.jpg) · [Gould Plaza comparison](../artifacts/ground-floor-polish/gould-plaza.jpg) · [Full-size screenshots](../artifacts/ground-floor-polish/ground-floor-screenshots.zip)

## Verification

The independent tester loaded a production build in desktop Chrome, traveled to
all four buildings through the in-game map, and checked walking, sidestepping
and camera turns. All four tests allowed movement, with no page errors or
failed asset requests. Ground checks confirmed the new apron at Kimmel and
continuous transitions from the plaza onto Stern's and Courant's thresholds.
At Stern, the player stops about 0.24 m farther from the visible jamb than the
character's normal clearance.

The upper building triangles above 13 m matched the earlier build. All 52
automated tests, formatting and production build passed. The matched
screenshots use the saved previous source commit and the final local code
with the same fixed exterior camera and daylight.

A small triangular opening in the original Courant wall is visible next to
the refreshed entrance. The new entrance landing is continuous across the
tested walking line.
[Chrome movement results](../artifacts/ground-floor-independent/after/browser.json) · [Geometry evidence](../artifacts/ground-floor-independent/after/geometry.json) · [Build and tests](../artifacts/ground-floor-polish/final-ci.log)

The subsequent [building ground QA](building-ground-qa.md) closes the original
Courant wall opening and checks other building bases across the whole map.
