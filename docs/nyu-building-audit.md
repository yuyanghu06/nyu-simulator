# NYU building audit

Reviewed in desktop Chrome on November 30, 2026. The scope covers all eight
dedicated NYU model roots and all 35 city map buildings explicitly marked as
NYU in the simulator’s facade data. All 43 loaded and have a daylight exterior
screenshot. The screenshots show the actual game scene with a fixed camera
and the interface hidden. The separate arrival screenshots use the normal
player camera. The check covers in-game exteriors and street approaches.

[Full-size screenshots and labeled sheets](../artifacts/nyu-building-audit/nyu-building-screenshots.zip)

## Findings

| Building | Finding | Evidence |
| --- | --- | --- |
| Silver Center | The park-facing and Washington Place walls hang roughly 1.1 to 1.2 meters above the sidewalk at six sampled points. This includes the gold entry panels. The collision boundary still stops the player at the exterior. | [Park-side close-up](../artifacts/nyu-building-audit/screenshots/silver-center-ground-gap.jpg), [Washington Place entrance](../artifacts/nyu-building-audit/screenshots/silver-center-entrance.jpg), [six measured probes](../artifacts/nyu-building-audit/silver-center-probes.json) |
| Leslie eLab | Selecting the building in the map lands on open ground, but the nearby wall pushes the camera from its usual 4.4 meters to about 0.9 meters behind the player. The player fills the lower center of the frame until they move away. | [Normal map arrival](../artifacts/nyu-building-independent/elab-arrival.jpg), [camera measurements](../artifacts/nyu-building-independent/simulated-arrivals.json) |
| Weinstein Hall and King Juan Carlos I Center | Both have an intended purple name plaque. Neither plaque is drawn because the game finds no eligible wall with qualifying mapped paving within its 3.2-meter search. The plaques for Vanderbilt, Pless, Brown and Goddard render with room to approach from the sidewalk. | [Plaque checks](../artifacts/nyu-building-independent/geometry.json) |
| Lipton Hall | The building has its own detailed model and two visible entrance bays. It has no named map stop. | [Lipton exterior](../artifacts/nyu-building-audit/screenshots/lipton-hall.jpg), [building-arrival checks](../artifacts/nyu-building-independent/browser.json) |
| Hayden Hall and College of Global Public Health | The visible sides render. Parts of both footprints lie beyond the southern edge of the playable map. | [Hayden Hall](../artifacts/nyu-building-audit/screenshots/hayden-hall.jpg), [Global Public Health](../artifacts/nyu-building-audit/screenshots/coll-of-global-public-health.jpg), [profile footprints](../src/data/facade-profiles.json) |

Chrome independently verified the seven named destinations for Bobst, Kimmel,
Global Center, Silver, Leslie eLab, Stern and Courant. Each selection closed the
map and allowed walking after arrival. Every one of 601 sampled street-height
wall points across the eight dedicated models blocked the player. The capture
and travel sessions logged no browser warnings, errors, or failed asset
requests. All 52 existing tests passed.

The audit did not compare every facade to real-world photos or check every wall
and entry. The 35 city map views show a representative side of each named
building. Narrow streets sometimes limit the view to part of the facade.

## Dedicated building models

[Sheet 1](../artifacts/nyu-building-audit/dedicated-1.jpg) · [Sheet 2](../artifacts/nyu-building-audit/dedicated-2.jpg)

- [Bobst Library](../artifacts/nyu-building-audit/screenshots/bobst-library.jpg) — Sandstone seams, tall divided windows and fitted entry bays.
- [Lipton Hall](../artifacts/nyu-building-audit/screenshots/lipton-hall.jpg) — Repeated divided sash and twin arched entrances. No map stop.
- [Kimmel Center](../artifacts/nyu-building-audit/screenshots/kimmel-center.jpg) — Glazed canopy, grouped windows and stepped upper stories.
- [Global Center](../artifacts/nyu-building-audit/screenshots/global-center.jpg) — Patterned screen panels and ground-floor glazing beside Kimmel.
- [Silver Center](../artifacts/nyu-building-audit/screenshots/silver-center.jpg) — Stone trim and recessed dark windows. A measured gap interrupts the wall and sidewalk connection.
- [Leslie eLab](../artifacts/nyu-building-audit/screenshots/leslie-elab.jpg) — Fitted storefronts on the Washington Place building. The map arrival crops the player camera.
- [Warren Weaver Hall (Courant)](../artifacts/nyu-building-audit/screenshots/courant-institute.jpg) — Repeated dark window bays with fitted trim above Gould Plaza and the garden.
- [Kaufman Management Center (Stern)](../artifacts/nyu-building-audit/screenshots/stern-school-of-business.jpg) — Kaufman Management Center, with its curved glazed section, facing Gould Plaza.

## Mapped buildings with added exterior detail

[Sheet 1](../artifacts/nyu-building-audit/mapped-1.jpg) · [Sheet 2](../artifacts/nyu-building-audit/mapped-2.jpg) · [Sheet 3](../artifacts/nyu-building-audit/mapped-3.jpg) · [Sheet 4](../artifacts/nyu-building-audit/mapped-4.jpg)

- [John W. Draper Program](../artifacts/nyu-building-audit/screenshots/john-w-draper-program.jpg)
- [Institute of French Studies](../artifacts/nyu-building-audit/screenshots/institute-of-french-studies.jpg)
- [Deutsches Haus](../artifacts/nyu-building-audit/screenshots/deutsches-haus.jpg)
- [Hayden Hall](../artifacts/nyu-building-audit/screenshots/hayden-hall.jpg)
- [Education Building](../artifacts/nyu-building-audit/screenshots/education-building.jpg)
- [Tisch School of the Arts](../artifacts/nyu-building-audit/screenshots/tisch-school-of-the-arts.jpg)
- [Pless Hall](../artifacts/nyu-building-audit/screenshots/pless-hall.jpg)
- [Center for Genomics and Systems Biology](../artifacts/nyu-building-audit/screenshots/ctr-genomics-and-systems-bio.jpg)
- [Brown Building](../artifacts/nyu-building-audit/screenshots/brown-building.jpg)
- [King Juan Carlos I Center](../artifacts/nyu-building-audit/screenshots/king-juan-carlos-i-center.jpg)
- [Cantor Film Center](../artifacts/nyu-building-audit/screenshots/cantor-film-center.jpg)
- [Glucksman Ireland House](../artifacts/nyu-building-audit/screenshots/glucksman-ireland-house.jpg)
- [Africa House](../artifacts/nyu-building-audit/screenshots/africa-house.jpg)
- [College of Global Public Health](../artifacts/nyu-building-audit/screenshots/coll-of-global-public-health.jpg)
- [Bonomi Family Center](../artifacts/nyu-building-audit/screenshots/bonomi-family-center.jpg)
- [Meyer Hall](../artifacts/nyu-building-audit/screenshots/meyer-hall.jpg)
- [Arthur L. Carter Hall](../artifacts/nyu-building-audit/screenshots/arthur-l-carter-hall.jpg)
- [Gallatin School of Individualized Study](../artifacts/nyu-building-audit/screenshots/gallatin-schl-indiv-study.jpg)
- [Academic Resources Center](../artifacts/nyu-building-audit/screenshots/academic-resources-center.jpg)
- [Goddard Hall](../artifacts/nyu-building-audit/screenshots/goddard-hall.jpg)
- [Furman Hall](../artifacts/nyu-building-audit/screenshots/furman-hall.jpg)
- [D’Agostino Hall](../artifacts/nyu-building-audit/screenshots/dagostino-hall.jpg)
- [Kevorkian Center](../artifacts/nyu-building-audit/screenshots/kevorkian-center.jpg)
- [Rufus D. Smith Hall](../artifacts/nyu-building-audit/screenshots/rufus-d-smith-hall.jpg)
- [Provincetown Playhouse](../artifacts/nyu-building-audit/screenshots/provincetown-playhouse.jpg)
- [La Maison Française](../artifacts/nyu-building-audit/screenshots/la-maison-francaise.jpg)
- [NYU Faculty of Arts and Science](../artifacts/nyu-building-audit/screenshots/faculty-of-arts-and-science.jpg)
- [NYU Graduate School of Arts and Science](../artifacts/nyu-building-audit/screenshots/graduate-school-of-arts-and-science.jpg)
- [Public Safety](../artifacts/nyu-building-audit/screenshots/public-safety.jpg)
- [Pless Annex](../artifacts/nyu-building-audit/screenshots/pless-annex.jpg)
- [Philosophy Building](../artifacts/nyu-building-audit/screenshots/philosophy-building.jpg)
- [Kimball Hall](../artifacts/nyu-building-audit/screenshots/kimball-hall.jpg)
- [Waverly Building](../artifacts/nyu-building-audit/screenshots/waverly-building.jpg)
- [Weinstein Hall](../artifacts/nyu-building-audit/screenshots/weinstein-hall.jpg)
- [Vanderbilt Hall](../artifacts/nyu-building-audit/screenshots/vanderbilt-hall.jpg)

## Close-ups

[Sheet 1](../artifacts/nyu-building-audit/closeups.jpg)

- [Silver Center — base at sidewalk](../artifacts/nyu-building-audit/screenshots/silver-center-ground-gap.jpg)
- [Silver Center — entrance](../artifacts/nyu-building-audit/screenshots/silver-center-entrance.jpg)
- [Leslie eLab — ground-floor frontage](../artifacts/nyu-building-audit/screenshots/leslie-elab-entry.jpg)
- [Bobst Library — entrance bays](../artifacts/nyu-building-audit/screenshots/bobst-library-entry.jpg)
