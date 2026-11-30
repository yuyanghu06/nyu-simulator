# Imported NYU landmark geometry

These pure Three.js modules are copied from the user’s existing Flock map.
They preserve the same coordinate origin, detailed facades and replacement rules.
The world loader extracts a detailed building before removing its old city-tile
triangles. Kimmel and Global Center use their own shared-wall-safe removal rules.
No Flock application, service or private-data dependencies are present.

See ../../docs/assets.md for source and attribution boundaries.

Tree crown styling is handled separately by ../foliage.js; these modules retain
the original building shapes and materials.

Kimmel and Global Center provide positions for LED strips fitted to their
existing entrances. The nighttime lighting module places and switches them.

Gould Plaza exposes its four original tree crown centers in planting metadata.
Its trunks, planters and shrubs stay merged; world.js adds the shared block-style crown
style at the original small courtyard-tree scale.
