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

## Loader behavior

The loader applies the existing Bobst transform, normalizes the arch to its
20.5-meter real-world reference height, extracts detailed buildings before
removing their old tile triangles, and loads the remaining world-space models at
identity. All source GLBs remain unchanged on disk. Collision uses saved building
footprints and a spatial grid of loaded ground triangles to determine what is
under each step. All sampling takes place in the browser.

## Full leafy park trees

The 88 original Washington Square tree positions, heights and trunks are retained.
Only their simplified faceted crowns are hidden. A local canvas texture draws
individual pointed leaves with transparent gaps, then 128 overlapping cards per
tree form an uneven broadleaf crown. A single instanced mesh renders the canopies,
with the same leaf cutouts in its shadow material. Supplemental merged tree crowns
use the same leaf treatment in one additional instanced mesh; their trunks and
low shrubs stay intact. No third-party tree textures,
code or image-generation service is used. Native city vertex colors and landmark
materials are preserved; warm color comes from scene lighting.

The four small Gould Plaza planter trees use this same leafy treatment in a third
instanced mesh. Their exact existing world positions, trunks and planters are
preserved. They keep approximately four-meter crowns, without the mature park
trees’ minimum size; low shrubs remain in the original merged plaza geometry.

## Street-level details

The existing pavement, lawn and park tree trunks use generated local textures.
Zebra crossings follow the tagged pedestrian crossings in the original offline
OpenStreetMap snapshot. Benches, lamps, bins, railings, racks, tree beds and
planting are original models at illustrative locations checked against the mapped
ground. Fountain water was animated inside the existing stone model. The matcha
carts were moved to pedestrian paving and oriented to face their arrival points.
