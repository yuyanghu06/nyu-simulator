# Exterior building detail

- `building-art.js` gives the mapped and modeled buildings lighter upper
  walls, cooler shaded bases, subtle painted color and banded reflections in
  glass. Dedicated and mapped NYU windows turn on at sunset and off at 10 p.m.
  New York time. Bobst keeps its light until sunrise.
  The source window colors mark glass in models that combine panes and walls
  in one mesh.
- `wall-panels.js` finds the faces of the mapped buildings and measures their edges.
- `context-facades.js` fits masonry and openings onto those walls. It uses the nearby
  sidewalk’s height to place entrances and storefronts.
- `facade-glazing.js` keeps daytime glazing colors and marks a stable mix of
  panes for warm interior light at night. It also draws curtains and blinds.

- `facade-geometry.js` shares fitted wall geometry helpers; `facade-materials.js`
  generates brick and stone textures without image downloads.
- `neighborhood-detail.js` models projecting surrounds, cornices, paneled entries,
  short stoops, ironwork, shops, fire escapes and church trim. Detail is combined
  per tile; lower street-facing floors receive the most window depth. Short solid
  stoops return footprints to the walking collision checks.
- `../data/neighborhood-profiles.js` supplies individual townhouse joinery and
  stable illustrative treatments for other surrounding buildings. It does not
  replace the source wall colors or mapped building shapes.
- `townhouse-foundations.js` fills small ground-level gaps under recognized
  townhouse walls down to proven sidewalk height. Upper walls and the building
  footprint stay in place; low openings attach to the completed wall.
- `campus-context.js` fits the original campus window grid with the richer campus glazing.
- `window-art.js` draws distinct apartment, tower and campus panes, including sash,
  shades and reflections. `window-relief.js` builds shallow beveled reveals and
  projecting sill edges along nearby lower floors.
- `mapped-wall-foundations.js` checks the original tile floor at each lower wall
  edge before extending that wall down to rendered ground. Rooftop setbacks have
  no matching floor and are excluded. `base-infill-windows.js` fits windows into
  completed street-facing ground stories.
- `facade-profiles.js` matches mapped footprints to published material references
  and gives recognized NYU buildings campus window treatments.
- `nyu-facades.js` and `nyu-trim.js` add the detailed Bobst and Lipton exteriors.
- `campus-entries.js` identifies selected NYU buildings with street-facing plaques.

`park-side-entries.js` builds Bobst's lower bronze vestibules and the closed
purple door pairs, canopy edge and glazing at Kimmel. The original lettering
is drawn on small canvas textures fitted to the two buildings.

The mapped-wall foundation pass matches each wall to its original floor edge
before filling the gap. For walls crossing the map cutoff, it samples nearby
grade on the playable part and supports the whole visible source span where
the original floor confirms the base.

## Bobst Library atrium

`park-side-entries.js` opens one of Bobst's bronze vestibules. `bobst-entry.js`
fits the atrium to the building and sidewalk, aims the map arrival at the
doorway, and supplies the solid room boundaries. `bobst-interior.js`,
`bobst-materials.js` and `bobst-furnishings.js` build the floor, upper
galleries, skylight, lights and lounge furniture.
