# Campus geometry and sources

This app uses a bounded, offline copy of the NYU Washington Square map from the
user’s Flock checkout. The source project is read-only; no credentials, contacts,
people photos, backend code or service configuration were copied.

## Imported files

- Sixteen 192-meter city building tiles around Washington Square, plus two
  original tiles for the Fifth Avenue view past 13th Street. The source
  contains 484 Manhattan tiles. The game selects nearby building triangles
  and the narrow avenue corridor when it loads.
- Original Bobst Library and Washington Square Arch GLBs, including their original
  embedded metadata, with a separate placement file.
- Generated Courant, Stern, Lipton, Washington Square fountain and Courant garden
  models, plus the original 88 park trees. These preserve their existing world positions and appearance.
- Mapped streets, sidewalks, park paving, lawns and park vegetation. The
  shipped street GLB contains the visible source triangles, with exact shared
  vertices written once. The original park vegetation GLB is clipped at load.
- Eight pure Three.js landmark/helper modules from Flock. They construct Silver
  Center, Kimmel, Global Center, Leslie eLab and Gould Plaza, remove replaced city
  geometry and preserve facade detail for Courant and Stern.
- A compact collision file containing only 439 nearby building footprints. The
  fountain basin and the two arch piers are added as separate obstacles in code;
  the arch’s central passage remains open.

The coordinate origin is latitude 40.73082, longitude -73.99733. X points east,
Z points south, Y points up, and one unit is one meter. The walking area is
within X −290 to 330 and Z −190 to 365 meters. The rendered Fifth Avenue view
continues north to about Z −550 meters using the same mapped street surfaces.

## Attribution and reuse

Street and park geometry uses [OpenStreetMap contributors’ data](https://www.openstreetmap.org/copyright), available under the Open Database License. Building massing uses the City of New York’s [3-D Building Model](https://data.cityofnewyork.us/City-Government/3-D-Building-Model/tnru-abg2/about_data) with local materials and geometry refinements.

The custom Bobst Library and Washington Square Arch models come from the Washington Square scene credited to
[nyu_grad_alley_2020](https://sketchfab.com/nyu_grad_alley_2020),
[Washington Square Park v03](https://sketchfab.com/3d-models/washington-square-park-v03-0f04d1749b7c418689eb2eb80a7ae522),
licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
The local exports isolate, rescale and position the models. Bobst’s rear façade was completed and the arch was refinished and capped.

The simulator’s code is original except for the explicitly imported NYU landmark
modules. Neither Stanford Simulator’s nor Berkeley Simulator’s shipped code,
artwork or campus data is copied. Those sites are interaction references only.
Three.js is distributed under its MIT license by its npm package.
The simulator uses the official Supabase Realtime JavaScript client to connect
players to the same campus. The client is distributed under the MIT license.
[Supabase Realtime JS](https://github.com/supabase/supabase-js/tree/master/packages/core/realtime-js)

The title screen uses the purple torch PNG supplied by the user, stored at
`public/nyu-torch.png`. The browser tab icon embeds that image inside a rounded
clip. The supplied image came without a license notice.

New York sunrise, sunset and sun direction are calculated locally using
[SunCalc 2.1.4](https://github.com/mourner/suncalc/tree/v2.1.4), distributed
under the [BSD 2-Clause license](https://github.com/mourner/suncalc/blob/v2.1.4/LICENSE).

Park chess uses original modeled pieces and the existing table and character
designs. [Chess.js 1.4.0](https://github.com/jhlywa/chess.js/tree/v1.4.0) provides
the rules under its [BSD 2-Clause license](../public/chess-js-license.txt).

## Loader behavior

The loader applies the existing Bobst transform, constructs the replacement arch at its
original mapped location using the official NYC Parks artwork dimensions, extracts detailed buildings before
removing their old tile triangles, and loads the remaining world-space models at
identity. All source GLBs remain unchanged on disk. Collision uses saved building
footprints and a spatial grid of loaded ground triangles to determine what is
under each step. All sampling takes place in the browser.

## Block-style trees

The original park trees, supplemental trees, Courant garden trees and four small
Gould Plaza trees retain their source positions and trunks. Stepped clusters of
solid, instanced cuboids replace the canopy meshes. The small sidewalk trees use
the same blocky style at their existing scale. The canopy blocks cast ordinary
solid shadows and require no foliage textures.

## Building façades

The existing CityGML building geometry supplies the planes, footprints, roof
profiles and heights. Wall finishes, window groups, sills and ground-level
openings are fitted to the clipped wall triangles and batched per map tile.
Street entrances use the height of the adjacent mapped sidewalk. Tall windows on the Judson buildings follow their historic church character.
Short service walls, narrow setbacks and clipped surfaces keep their masonry
where an opening does not fit.

The [NYC Property Address Directory](https://data.cityofnewyork.us/d/bc8t-ecyu)
connects building numbers to the matching CityGML shapes for named profiles.
The [NYC Municipal Archives](https://www.archives.nyc/blog/2019/5/10/greenwich-village-and-the-square)
describes Washington Square North’s red brick townhouses.
[Village Preservation](https://villagepreservation.org/2011/07/15/recladding-reevaluating/)
documents the pale tower and red brick wing of 2 Fifth Avenue, and the
[Landmarks Preservation Commission](https://s-media.nyc.gov/agencies/lpc/lp/0196.pdf)
documents Judson's buff brick, terra cotta and tall windows. The
[One Fifth Avenue materials reference](https://media.villagepreservation.org/wp-content/uploads/2021/02/14231830/16-Fifth-Avenue_2021-02-16_CB2-again-Presentation_Full.pdf)
shows buff masonry and dark window frames. NYU’s
[law campus tour](https://www.law.nyu.edu/operations/nyulawcampus),
[Weinstein residence page](https://meet.nyu.edu/locations/weinstein-residence-hall/),
[Steinhardt tour](https://steinhardt.nyu.edu/admissions/visit-and-information-sessions/graduate-admissions-campus-tours)
and [Brown Building history](https://meet.nyu.edu/life/city-life/nyus-buildings-and-their-incredible-histories/)
inform the selected campus profiles.

Bobst and Lipton geometry keeps its existing bays and materials. The new
details follow the [NYU Bobst exterior](https://library.nyu.edu/locations/elmer-holmes-bobst-library/)
and the [Lipton renovation architects’ reference](https://www.mad-nyc.com/projects/lipton-residence-hall).
The sandstone seams, mullions, entrance work and small campus plaques are
original models. The reference pages are credited for their architectural
information. Their photographs are not bundled with the game.

Colors outside the reference-matched profiles use the source map’s local
masonry palette. Individual windows and trim on those buildings are approximations
fitted to the source shapes.

## Street-level details

The existing pavement, lawn and park tree trunks use generated local textures.
Zebra crossings follow the tagged pedestrian crossings in the original offline
OpenStreetMap snapshot. Benches, lamps, bins, railings, racks, tree beds and
planting are original models at illustrative locations checked against the mapped
ground. Fountain water was animated inside the existing stone model. The matcha
carts were moved to pedestrian paving and oriented to face their arrival points.

On Washington Square South, a fitted concrete face closes the open gap between
the low sidewalk and raised park path. The riser and its ramp returns share
the existing concrete texture. A narrow strip fills the break in the lower
walking surface west of the ramp. The location and grades come from the saved
street geometry.

Fifth Avenue uses the campus window and trim treatment on the two nearer
blocks of the north view. Fitted concrete paving closes the measured ground
gap on the east sidewalk between the existing crossings near the old map edge.

## Individual surrounding buildings

The townhouse joinery, paneled doors, transoms, stone surrounds, cornices, shallow
stoops, ironwork, shop awnings and selected apartment fire escapes are original
procedural models. Glass, curtain and blind variations are generated in code.
They use the existing mapped wall planes and colors, with original illustrative
detail choices keyed to the known building profiles. No additional photographs,
third-party models, textures or private data are imported for this pass. See
[local verification](context-building-verification.md) for what was checked.

## Washington Square Arch replacement

The original imported arch GLB is retained unchanged for provenance but is no longer loaded. The simulator now constructs original Three.js geometry with a 22.4028 m height, 17.3228 m maximum cornice width and 9.144 m opening. These follow [NYC Parks' artwork inventory](https://nycgovparks.org/parks/washington-square-park/monuments/1657), which differs from the commonly quoted 77 ft height. Depth and sculpture are approximate. The two faces have their respective inscriptions and decorations; 95 modeled coffers decorate the tunnel. No reference photos are shipped as textures. See [model references](arch-reference.md).

## Lawn-edge fences

The fences are original low dark metal wire-grid geometry. Positions come from the boundary edges of the existing mapped paving, checked against the highest visible ground on both sides and restricted to Washington Square Park. This matters because the grass mesh continues underneath some paved paths. The fences are placed just inside visible grass and follow sampled ground height. Thin walking obstacles follow the visible fence bays. Old illustrative rail fragments are superseded; other street furniture is preserved. Fence style and height are approximate, based on the official Conservancy photographs linked in [the reference notes](arch-reference.md).

## Christmas tree

The evergreen, stand, wire strings, warm lights, red/gold ornaments and star are original Three.js geometry. No external model or photograph is bundled. The [Washington Square Association's holiday-tree tradition](https://www.washingtonsquarenyc.org/the-annual-holiday-tree-lighting) informs the 45-foot total height. Crown width and decorations are illustrative; the tree is centered beneath the arch with room to walk on both sides. Ground support and the source map's center sampling hole are documented in the tree verification notes.

The source map has no ground triangle at the exact arch center. A small original stone support beneath the tree stand fills the visible terrain-to-paving gap; its top follows verified adjacent paving at Y 0.725 m and its bottom rests on the scene underlay at Y −0.13 m. This support stays inside the tree obstacle. The source map files are unchanged.

## Sidewalk fixtures and window detail

The curbside lamps, mailboxes, cabinets, notice boards and hydrants are original
models. Their paper posters, labels and tags are drawn in the browser. Fixture
locations are illustrative and selected on the actual mapped sidewalks. New
apartment, tower and campus glazing is generated locally for day and night. The
wall repair reads the original building floors and mapped paving, leaving the
imported GLBs intact.

The shared world now also adds a bounded original paving plane beneath the arch, registered as ground before collision sampling. Its top follows the adjacent pavement at approximately Y 0.724 m, so the player does not fall into the source hole or encounter a large exit step. This preserves working routes on both sides of the holiday tree.

## Street-level NYU entrances

The Kimmel, Bobst, Stern and Courant entrance trim, glazing, signs and threshold
surfaces are original simulator geometry and canvas lettering. Their architectural
references are credited in [the ground-floor report](ground-floor-polish.md).
The game continues loading the saved map geometry and includes the new threshold
tops in its walking ground.


## Live weather

[Open-Meteo](https://open-meteo.com/) provides current conditions for the
park's fixed coordinates, under its [CC BY 4.0 data license](https://open-meteo.com/en/licence).
The game groups the original weather codes into clear, cloudy, fog, rain, and
snow, then draws its own sky and precipitation. The free hosted service is
used for this noncommercial simulator. The requests use Washington Square's
coordinates and do not read the player's location. Weather data does not set
the game clock.

## Bobst Library atrium

The Bobst atrium is an original model based on the photo supplied for this
project. Its carpet, bronze screens and skylight textures are generated in
code. The model fits inside the original Bobst shell, with the ground floor
connected to the westmost park-facing vestibule.
