# Campus geometry and sources

This app uses a bounded, offline copy of the NYU Washington Square map from the
user’s Flock checkout. The source project is read-only; no credentials, contacts,
people photos, backend code or service configuration were copied.

## Imported files

- Sixteen 192-meter city building tiles around Washington Square, plus a small
  selection manifest. The source contains 484 Manhattan tiles; the others are
  omitted. At load time, triangles outside the local campus bounds are removed
  from the rendered index buffers.
- Original Bobst Library and Washington Square Arch GLBs, including their original
  embedded metadata, with a separate placement file.
- Generated Courant, Stern, Lipton, Washington Square fountain and Courant garden
  models, plus the original 88 park trees. These preserve their existing world positions and appearance.
- Mapped streets, sidewalks, park paving/lawns/water and park vegetation. The
  complete original GLBs are retained, but geometry outside the requested campus
  is removed from rendered indices when loading.
- Eight pure Three.js landmark/helper modules from Flock. They construct Silver
  Center, Kimmel, Global Center, Leslie eLab and Gould Plaza, remove replaced city
  geometry and preserve facade detail for Courant and Stern.
- A compact collision file containing only 439 nearby building footprints. The
  fountain basin and the two arch piers are added as separate obstacles in code;
  the arch’s central passage remains open.

The coordinate origin is latitude 40.73082, longitude -73.99733. X points east,
Z points south, Y points up, and one unit is one meter. The playable/rendered
campus bounds are X −290 to 330 and Z −190 to 365 meters. Paulson Center and
Manhattan beyond this neighborhood are outside this version’s scope.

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

The title screen uses the purple torch PNG supplied by the user, stored at
`public/nyu-torch.png`. The browser tab icon embeds that image inside a rounded
clip. The supplied image came without a license notice.

New York sunrise, sunset and sun direction are calculated locally using
[SunCalc 2.1.4](https://github.com/mourner/suncalc/tree/v2.1.4), distributed
under the [BSD 2-Clause license](https://github.com/mourner/suncalc/blob/v2.1.4/LICENSE).

## Loader behavior

The loader applies the existing Bobst transform, normalizes the arch to its
20.5-meter real-world reference height, extracts detailed buildings before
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
