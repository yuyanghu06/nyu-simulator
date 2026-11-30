# Player movement verification

Independent tester, November 30, 2026. Scope: animated idle, smooth transitions,
retained facing and automatic captured mouse control. The voxel shapes and colors
remain the existing character. Stanford Simulator is the feel reference; its
exact animation timing was not measured or copied.

## Automated behavior checks

`node --test tests/player-motion.test.js` passes all 10 checks. The tests use the
actual player and input modules with disposable browser-event and collision
fixtures. They verify:

- Walking starts gradually, stops promptly and blends back to standing.
- Diagonal walking does not gain speed; 30 and 120 frames per second give similar travel distance.
- Body turning is gradual and retains the travel heading after stopping.
- Idle moves the body subtly without moving the player's ground position.
- Feet stop cycling when a wall blocks travel.
- Running has a stronger gait and blends back to walking.
- Jumping has a distinct airborne pose, lands, and does not repeat while held.
- Pause stops immediately and does not resume old held keys.
- Captured mouse movement turns view and idle facing with no held button; unlock clears movement and pause releases capture.
- Touch dragging still turns the view without desktop capture.

These checks were first run against the old player: six motion requirements
failed. All pass against the updated player. The new test file passes Prettier.
The orchestrator's final `npm run ci` also passes formatting, all 32 current tests
and the production build. That whole-repository run was performed by the
orchestrator; the 10 player checks above were independently rerun by the tester.

## Actual Chrome checks

Started on the existing local Vite server at port 5177, then used the production
preview at http://127.0.0.1:4177/ to avoid reloads from simultaneous arch/building
work. No server or dependency was installed by the tester.

- Native Chrome Play click captured the mouse: Chrome displayed its "press esc"
  cursor-release notice and the canvas reported `mouseCaptured=true`.
- Captured mouse motion changed compass N to NE. W then traveled from
  `(19,-23)` to `(20.66,-25.43)`, following the turned view. The automation API
  supplies drag motion, so native mouse deltas were checked with a drag; the
  independent event test proves that the handler does not require a held button.
- Standing shows subtle upper-body sway/breathing. A turns and moves the body
  sideways; stopping keeps its heading. Walk and Shift+W run transition smoothly.
- Space showed the player airborne at y=1.31 m near the arch, with a separate
  limb pose, then returned to the pavement. The automated test covers holding
  Space without repeated bouncing.
- Escape released capture and opened settings. Close settings resumed and
  captured again. M opened the map and released capture; selecting the matcha
  destination moved the player and recaptured. E opened the conversation and
  released capture; its Done button resumed/captured.
- V switched to first person and back. 2 enabled flight; Space rose to 26.49 m;
  1 returned to safe walking ground. Map travel to the fountain remained usable.
- Final browser warnings and errors log was empty. Final stable preview tab was
  kept open as the deliverable.

Early semantic tab clicks did not capture before Chrome was focused natively;
real native Play/world clicks and subsequent preview resume/travel checks did.
There is no remaining application capture failure from that observation.

## Evidence and limits

- `artifacts/player-movement/idle.png`: existing saved green shirt on port 5177.
- `artifacts/player-movement/turned-idle.png`: retained sideways idle heading.
- `artifacts/player-movement/jump.png`: distinct airborne pose on port 4177.
- `artifacts/player-movement/final-preview.png`: final stable production preview.

No shirt preference was changed. Port 4177 has separate browser storage and uses
the default violet shirt; port 5177 retains its saved green preference. Physical
touch hardware and other browsers were not tested. No exact numerical match to
Stanford is claimed. Meaningful collision/gait behavior is covered with an
isolated wall fixture; this pass did not repeat every neighborhood walking route.

Result: PASS for the requested player movement and captured control scope.
