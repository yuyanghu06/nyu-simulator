# Exterior building detail

- `wall-panels.js` finds the faces of the mapped buildings and measures their edges.
- `context-facades.js` fits masonry and windows onto those walls. It uses the nearby
  sidewalk’s height to place entrances and storefronts.
- `facade-glazing.js` keeps daytime glazing colors and marks a stable mix of
  panes for warm interior light at night. Window frames stay dark.
- `facade-profiles.js` matches mapped footprints to published material references
  and gives recognized NYU buildings campus window treatments.
- `nyu-facades.js` and `nyu-trim.js` add the detailed Bobst and Lipton exteriors.
- `campus-entries.js` identifies selected NYU buildings with street-facing plaques.
