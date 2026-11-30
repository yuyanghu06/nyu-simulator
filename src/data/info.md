# Map drawing data

map.json contains the actual Washington Square Park outline and path centerlines from the same attributed offline OpenStreetMap snapshot used by the 3D scene. It contains no account or personal data.

crossings.json stores zebra crossing centerlines from the same attributed offline map, limited to Washington Square and the streets around campus. street-dressing.json places original illustrative furnishings at the edges of those paths and sidewalks.

facade-profiles.json pairs selected CityGML footprints with addresses and façade treatments using the NYC Property Address Directory. Profiles identify individual buildings without including resident or account information.

`neighborhood-profiles.js` supplies original illustrative door, window and cornice
choices for individual townhouses and other surrounding buildings. Building IDs
refer to the existing public footprint profiles. These details do not claim exact
surveyed accuracy and contain no resident information.
