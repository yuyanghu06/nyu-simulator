# Behavior checks

`npm test` runs a small set of meaningful simulator checks with real local GLB
assets and Three.js geometry. It loads the bounded campus, checks usable landmark
arrivals and raised ground, walks/runs/jumps a player, checks wall collision and the
walking camera, talks to all fictional street scenes, and summons/lands pigeons.
`campus-lighting.test.js` checks summer and winter sunrise and sunset switching,
including a sunset on the following UTC day and the 10 p.m. New York cutoff.
It also checks that one open scene
can change from daylight to night and back.
`campus-weather.test.js` checks the fixed park coordinates, the five scene
conditions, the 15-minute refresh, and use of the last valid condition if a
request fails.

`character-appearance.test.js` checks that switching from Soft black to
Blond recolors every piece of visible hair, including both front locks.

`remote-players.test.js` checks that an online avatar starts at its current
position, moves smoothly, and jumps to map destinations. It also checks numbered
transparent titles, continued drawing, cleanup when a player leaves, and
switching avatars while the online player stands still.

The Node fixture supplies a no-op 2D canvas context for signs, encounter text,
and foliage textures.
It does not render WebGL and cannot establish visual quality. Actual Chrome checks
and screenshot evidence are recorded in `docs/verification.md`.

`player-motion.test.js` checks player motion and input with isolated DOM/collision fixtures. Browser checks establish visible animation quality and native mouse capture.
It also checks that sitting twice and then standing restores the avatar’s walking
pose and the position from which the player approached the table.

`chess-ai.test.js` checks that the park opponent proposes a legal move without
changing the board or move history, takes immediate mate, and stops at game end.

`neighborhood.test.js` loads the actual campus and checks fitted glazing, modeled
doors against the wall mesh, same-grade open sidewalk approaches (including
documented setbacks), real mesh support beneath raised entrances, solid stoop
collision and bounded per-tile detail. It checks lit window coverage for every
NYU map profile, and the night switch for the eight detailed models and Tisch
Hall. Its source-geometry checks complement the actual street views in `docs/context-building-verification.md`.

`arch-fences.test.js` measures the actual arch opening and stone geometry, compares pier collision with visible bases, verifies model placement and a complete walk-through, checks fence bays against visible lawn and paving, keeps usable paths open, and searches on-foot routes to every encounter. Browser evidence lives in `docs/arch-verification.md`.

`christmas-tree.test.js` measures the complete decorated tree and its solid support, checks stone clearance, verifies its central obstacle and retains usable side passages/arrivals. It records the existing source ground-sampling hole explicitly.

`sidewalk-window.test.js` checks repaired walls against the actual source floor
and playable ground, beveled window support across all 16 tiles, fixture
clearance and artwork attachment, and the existing night lighting switch.

The building-base tests in `simulator.test.js` and
`sidewalk-window.test.js` cast low rays through previously open wall sections
at Silver, Stern, Courant and the city map edges. They also check the actual
Silver threshold height and two visible wall ends beyond the walking boundary.


- campus-play.test.js checks rebinding and saved settings, timed route
  checkpoint order, and canceling a route.
- player-motion.test.js checks that remapped action keys do not also move
  the player and that the fountain basin does not collapse the swim camera.

The Bobst walkthrough test takes the player from the map arrival through the
open door onto the atrium floor and back to the sidewalk. It checks a closed
bay, a side wall, a lounge table and an open aisle between seating groups.
