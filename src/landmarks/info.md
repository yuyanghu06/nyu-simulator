# Imported NYU landmark geometry

These pure Three.js modules are copied from the user’s existing Flock map.
They preserve the same coordinate origin, detailed facades and replacement rules.
The world loader extracts a detailed building before removing its old city-tile
triangles. Kimmel and Global Center use their own shared-wall-safe removal rules.
No Flock application, service or private-data dependencies are present.

See ../../docs/assets.md for source and attribution boundaries.

Tree crown styling lives in ../foliage.js. The building constructors supply
the original shapes and materials. The world loader applies the shared wall
and window finish from ../architecture/building-art.js.

Kimmel and Global Center provide positions for LED strips fitted to their
existing entrances. The nighttime lighting module switches these strips, the
window lights on all eight dedicated NYU models, and the Gould Plaza lights.
The building lights switch off at 10 p.m. Bobst stays lit until sunrise.

`gould-plaza.js` keeps the mapped courtyard outline and door levels. The frontage
module adds the timber canopy, black mesh, street ramp and stairs. The furnishings
module builds the new planting beds, small trees, chairs, poles and glowing seats.
The lower terrace in `gould-plaza.js` joins the street ramp to the existing
door elevations. The fitted slab underneath follows the same slope as the pavers.
`tisch-plaza-front.js` adds the new ground-floor frontage to the mapped Tisch
Hall. `gould-plaza-building-faces.js` fits the tall Warren Weaver glass bays
and the sloped upper Kaufman glass to the existing buildings.
See [Gould Plaza references](../../docs/gould-plaza-reference.md).

## Original Washington Square Arch

washington-arch.js replaces the coarse imported arch at its existing map transform. arch-kit.js batches stone geometry, shares vertices within each primitive through triangle indices, and draws subtle inscription textures; arch-sculpture.js builds original simplified carvings and statue groups. NYC Parks dimensions determine the opening and overall proportions. Both visible base rectangles supply walking obstacles. The 95 coffered ceiling panels are modeled geometry. Fine relief and sculptures are approximations; see ../../docs/arch-reference.md.

christmas-tree.js creates the original festive evergreen as a sibling of the arch. The tree uses layered branch geometry, warm emissive lights, ornaments and a star; its ground placement and side passages are verified separately from the bare masonry.

The tree uses verified entrance paving to set its stand height; its small foundation remains below the visible paving. world.js restores the missing under-arch paving before the ground sampler is indexed, preserving both side walking routes.

## Street-level entrances

Kimmel's glass entry includes sidewalk-height purple doors, a short paving strip
and shallow collision boxes fitted to its glazing and hardware. The world loader
adds its paving to the existing ground sampler.

`plaza-entrances.js` fits the glazed Stern vestibule to the source rotunda and
the brick-framed Courant entry to a measured Warren Weaver Hall wall. Small
threshold surfaces link both entries to the existing raised plaza. The original
upper windows continue to use `courant-stern.js` for fitted trim. See
[references and verification](../../docs/ground-floor-polish.md).

Silver Center's foundation ties the original stone perimeter to the shared
ground and its entrance thresholds to Washington Place. `plaza-foundations.js`
finds original floor-backed wall edges on Stern and Courant and fits masonry
below the raised source shells. The existing plaza and street supply the local
heights. See [building ground QA](../../docs/building-ground-qa.md).
