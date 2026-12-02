# Project notes

## 2026-11-30

- User requested a new Documents folder named `nyu simulator`, initialized as a
  repository, with a playable NYU adaptation of Stanford Simulator and Berkeley
  Simulator. Use the existing Flock map as the NYU reference.
- This is a separate local project. Publication, multiplayer services and a remote
  Git hosting account have not been requested.

- User narrowed the world to Washington Square Park and surrounding campus buildings.
- Include fictional corner residents and unhoused chess players, expensive matcha cafés, suited finance students near Stern, park performers and a Pigeon Man who summons birds.
- Match the reference simulators’ fuller leafy tree appearance. Use the Flock map’s warm atmosphere, while preserving building shapes and each building’s original colors. Warm atmosphere does not authorize recoloring buildings.

- Completed local playable version with independent browser checks and review. Run `npm run dev`; see README.md and docs/verification.md for controls and limits.

- User later requested a public repository and Vercel production deployment. [Public source](https://github.com/yuyanghu06/nyu-simulator) and [live game](https://nyu-simulator.vercel.app/).

- User requested modeled walls and windows for each surrounding building, more
  detail for the NYU buildings, and stylized blocky trees. The blocky crowns
  replace the earlier leafy canopy styling.

- User requested a detailed individualization pass for townhouses and all non-NYU buildings. Keep existing footprints and wall colors; give adjacent frontages distinct architecture and more modeled detail.

- User requested a Washington Square Arch modeling pass to better match the real monument. Use the original model location; improve both faces and preserve walk-through gameplay.

- Player movement request: use Stanford Simulator (https://stanfordsimulator.com/) as the feel/animation reference. Preserve our current voxel character look. Capture the mouse at the center and turn view/character automatically, without holding a mouse button.

- User added low park fences where paths meet grass. Follow the visible mapped lawn edges and keep paths and entrances open.

- Completed the local player animation/control pass: breathing and weight shifts at idle; smooth walking/running/turning; separate jump/landing poses; captured automatic mouse steering with Escape release. Existing voxel appearance is preserved. Independent browser checks/evaluation and final32-test CI/build pass. See docs/player-verification.md; preview at http://127.0.0.1:4177/.

- User may be away from the computer. Independently test the finished work and embed screenshots of all visible changes directly in the chat; do not rely on the user opening the game to review it. Requested November 30, 2026.

- Visual reporting preference (2026-11-30): assume the user is away from this computer. Test the work directly and embed screenshots of every visible change in the chat stream; do not rely on the user opening a local preview to review it. Include a motion preview when needed to show animation clearly.

- User is away from this computer and wants pictures of all work directly in the chat; do not depend on their ability to test the local preview.
- User requested a Christmas tree beneath the arch after the arch/fence pass was accepted. Keep walking routes on both sides and include day/evening pictures.

- Completed the local surrounding-building pass: distinct townhouse doors/windows/cornices, deeper architectural trim, shop awnings, apartment fire escapes, grounded steps and corrected east-townhouse bases. Independent Chrome checks,34tests/build and evaluator acceptance pass. See docs/context-building-verification.md. Finished screenshots are delivered directly in chat.

- User requested better windows across the map and more sidewalk lamps, postboxes, posters and graffiti. Fix the visibly floating red block from the Courant street screenshot and check the other loaded asset families for the same gaps.

- Requested and completed a photo-informed Washington Square Fountain model and a campus-wide character collision walkthrough. See the two milestones and docs/fountain-asset-review.md.

- Completed the arch, lawn fences and Christmas tree locally with independent acceptance. Both side passages and fence-camera behavior work; all 52 tests and the production build pass. Pictures are provided directly in chat; final evidence is docs/christmas-tree-verification.md.

- Completed the window and sidewalk pass locally. Grounded the floating Courant-side red block, upgraded mapped windows across 16 tiles, and placed 112 sidewalk fixtures with original posters and graffiti. Independent Chrome checks, 51 tests and build pass. The chat includes finished screenshots.

- Completed the November 30 ground-level polish for Kimmel, Bobst, Stern and
  Courant. Independently checked all four map approaches and shared matched
  before-and-after screenshots. See docs/ground-floor-polish.md.

- Completed the November 30 atmosphere update with original drifting clouds,
  softer daylight, and haze over distant scenery. The sky follows New York
  time. Independent Chrome verification and review passed, along with all 52
  tests and the build. [Campus atmosphere](milestones/campus-atmosphere/info.md).

- The user found building walls floating after the entrance pass and asked to
  audit every building. The building-ground QA checked all eight dedicated models
  and all 16 city tiles, repaired confirmed gaps and verified the local result.
  See docs/building-ground-qa.md.

- Pushed the full working tree to GitHub main in 16311ca. The public
  game now has the cloud and haze update. All 54 tests and independent
  live Chrome checks passed.

- Repaired the sidewalk joint and original ramp approach on Washington Square
  South, continued the Fifth Avenue view beyond the old northern cutoff, and
  packed the street model losslessly. The matched Chrome download fell from
  21.57 MB to 6.44 MB. Independent review and all 58 tests passed.
  [Street continuity](milestones/street-continuity/info.md).

- Published the sidewalk, Fifth Avenue and map optimization update in
  08b17a3. Independent Chrome verified walking, turns and map travel
  in the public simulator.

- November 30, 2026. The user prioritized a prettier game during the campus
  play overhaul and requested a minimap that fits the game's style. The
  local update has layered trees, refined people, a campus flyover and the
  violet map, plus the guest movement and activity features. See
  [Campus play and art](milestones/campus-play-and-art/info.md).

- November 30, 2026. The user supplied four photos of the renovated Stern
  plaza and noted that the white pieces in front of Tisch glow at night.
  Use the photos for the West Fourth Street frontage, the courtyard, seating
  and Tisch Hall. [Gould Plaza renovation](milestones/gould-plaza-renovation/info.md).

- November 30, 2026. The user clarified that the tall wall alongside the
  West Fourth ramp at Gould Plaza is black mesh.

- November 30, 2026. The user asked to make the West Fourth slope lower.
  Lower the ramp and frontage, then tie the courtyard back into the doors.

- User requested in-world chess from directly over the board, with the player
  sitting in the empty seat and a basic AI opponent. Keep the two original
  regulars seated together and duplicate a third regular at the playable table.

- November 30, 2026. While the player is riding, add pedestrians who appear at
  random up ahead. Add Citi Bike stations and use E to get off a bike.

- November 30, 2026. Remove the fixed bottom-left toolbar shown in the screenshot
  and push the update.

## 2026-12-02

- Added the photographed Bobst atrium inside the existing library. The Bobst
  map stop faces the open park-side doors. Walk through the lobby into the
  furnished lounge and look up at the screened galleries and skylight.
  [Bobst atrium milestone](milestones/bobst-atrium/info.md).

- Pushed the Bobst atrium to GitHub main in 7789d39. Verified the full walk
  into the lounge, skylight view and return to the sidewalk on the public game.
