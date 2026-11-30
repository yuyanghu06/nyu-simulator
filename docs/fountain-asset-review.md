# Fountain and campus asset review

The user's photo guided the basin profile and the water. The model uses a rounded
gray stone rim, stepped courses, staggered joints, a low dark center disk,
perimeter nozzles, a dense white center plume, and lighter inward jets. The water
has moving waves and foam where the jets meet the pool. The model is drawn in
code and fits the saved fountain position. The photo was used as a reference.
[Washington Square Park Conservancy fountain history](https://www.washingtonsqpark.org/history).

The mapped ground has a circular cutout around the old fountain. The new
walkable stone apron covers it, and the basin stops players at the outer step.
Another ground cutout beneath the arch is now covered by paving that meets
the adjoining plaza and keeps both passage lanes open.

The solid shapes use heights fitted to the animated avatar, planted beds,
benches, fixtures, street scenes, tree trunks and crowns, and Bobst's modeled
base and entrances. Low canopies let players walk underneath and stop a jump
before their head reaches a branch. Spray, birds, and small grasses remain
decorative. The floor surfaces at Gould Plaza keep their slopes and stairs.

Independent Chrome verification and a final run through the production build
each used all 16 map destinations and repeated
walks into the fountain and the southern matcha counter. The avatar stopped
outside both, and the matcha conversation and pigeon interaction worked. The
game reported no browser warnings or errors. Screenshots are under
`artifacts/fountain-detail/`. The wide, rim and overhead fountain views use
the game models and renderer with fixed review camera positions. The files
`fountain-motion.gif`, `final-game-fountain-rim-stop.png`, and
`final-game-matcha-counter.png` show the moving spray and walking stops.

The independent tests checked 160 apron points, eight sprint approaches to the
fountain, 123 imported trunks, 4,346 fixture-volume points, all 13 encounter
characters, 5,271 wall cross-sections across the 16 loaded city tiles, and 22
Bobst façade points. The independent review repeated jumps at ten tree crowns
that previously intersected the avatar. Every crown cleared the avatar in the
retest. Building geometry checks sample the modeled walls and approaches.
Formatting, 52 tests, and the production build passed with Vite's existing
bundle-size notice.
