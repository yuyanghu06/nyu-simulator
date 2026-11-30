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

## Original Washington Square Arch

washington-arch.js replaces the coarse imported arch at its existing map transform. arch-kit.js batches stone geometry and draws subtle inscription textures; arch-sculpture.js builds original simplified carvings and statue groups. NYC Parks dimensions determine the opening and overall proportions. Both visible base rectangles supply walking obstacles. The 95 coffered ceiling panels are modeled geometry. Fine relief and sculptures are approximations; see ../../docs/arch-reference.md.

christmas-tree.js creates the original festive evergreen as a sibling of the arch. The tree uses layered branch geometry, warm emissive lights, ornaments and a star; its ground placement and side passages are verified separately from the bare masonry.

The tree uses verified entrance paving to set its stand height; its small foundation remains below the visible paving. world.js restores the missing under-arch paving before the ground sampler is indexed, preserving both side walking routes.
