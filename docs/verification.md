# Independent verification — November 30, 2026

Tester owned only `tests/` and this evidence file. Application changes were made
by other agents. No business services, private data, model API or deployment used.

## Executed commands

- `npm test`: PASS, five meaningful behavior tests, zero failures; approximately
  2.9 seconds including actual local GLB loading.
- `npm run build`: PASS, Vite 8.4.0; JavaScript bundle about 759 kB (202 kB gzip).
  Vite reports its standard chunk-size warning. This is a local build, not a deployment.
- `npx prettier --write tests/simulator.test.js`: PASS.

The Node checks use real campus GLBs and collision polygons. The fixture provides
browser URL handling and a no-op 2D canvas context, so these checks do not claim
that leaves or signs were rendered. Checks cover:

1. All nine campus arrivals are outside building walls; arch center is open, pier
   and fountain basin block walking; park and Gould Plaza have correct raised ground.
2. Walk, run, pause, jump and landing produce actual position changes.
3. Sustained movement cannot enter Bobst; flight rises and returns to safe ground;
   first-person camera hides the player body.
4. All seven street encounters stand outside building footprints and return their
   own dialogue; player shirt changes do not recolor other people.
5. Pigeon Man makes all 22 birds rise and then land.

## Executed Chrome checks

Actual local page at `http://127.0.0.1:5177/`, controlled using CUA. New independent
Chrome tab was used because the implementation agent's tab could not be claimed
across browser sessions. No browser state was mutated through JavaScript; read-only
DOM attributes supplied position and performance evidence.

- Campus loaded to `data-ready=true`; live title flyover and full leafy park crowns
  rendered. Individual building material colors remained varied.
- Play entered the world. One-second W hold moved 3.48 m; Shift+W moved 6.63 m.
  Left-arrow hold changed compass N to NW. Space raised player Y from 0.73 to 1.30.
- Arch travel plus 6.2-second sprint crossed the opening: `[27,0.71,-21]` to
  `[13.78,0.73,-62.30]`, with the player visible beyond the north side.
- Campus map search for matcha returned both distinct cafes. Travel and E dialogue
  worked for the $12 cafe, chess players, Finance Circle and Pigeon Man. Finance
  characters stood on Gould Plaza tiles. Summoning visibly put the birds in flight.
- First-person camera changed the view and DOM state. Fly rose to Y=27.87;
  switching back returned to ground. Daylight cycled Golden hour → Afternoon → Blue hour.
- Green shirt selection changed the visible player and selected swatch.
- Corrected map outline and paths align with the campus footprint in the desktop
  map view. Screenshot saved after the source-data correction.
- A 390×844 viewport showed a usable map dialog, settings and game HUD, without
  horizontal overflow (`scrollWidth=390`, `clientWidth=390`). Location and top
  controls did not overlap. Viewport override was reset after inspection.
- Observed desktop performance was normally 27–29 fps, with a 24 fps sample during
  travel; draw calls ranged around 900–1,751 including renderer shadow work. This
  is one actual Chrome environment, not a performance guarantee.

## Screenshot evidence

Ignored local artifacts created through CUA screenshot capture:

- `artifacts/matcha-street.png`
- `artifacts/pigeon-man.png`
- `artifacts/stern-finance.png`
- `artifacts/campus-map.png`
- `artifacts/mobile-map.png`
- `artifacts/mobile-game.png`
- `artifacts/nyu-title-final.png`
- `artifacts/stern-finance-final.png`
- `artifacts/pigeon-flock-final.png`

## Limits and follow-up

A desktop viewport override is not a physical touch-device test. No Safari,
Firefox, low-end phone or multiplayer test was run. Park/building placement is
based on the supplied map; this does not establish survey-grade or photographic
accuracy. Several surrounding buildings retain simple source massing.

Final clean reload after the PCF constant and Gould canopy changes passed. The
console returned an empty warnings/errors list. The final Stern screenshot shows
leafy crowns in the planters, unchanged trunks and plaza placement. Final title
screenshot shows the complete bounded neighborhood.

A sustained 8.5-second sprint toward Bobst stopped at the saved building boundary:
`[15,0.18,117]` to `[14.56,0.16,119.65]`; it did not enter the building.

The final Pigeon Man interaction was retested after the evaluator’s requested
change: E showed the toast “Pigeon Man called the flock.”, opened zero dialogs,
and the flock visibly rose without a blurred overlay. Saved
`artifacts/pigeon-flock-final.png`. Other conversation checks above preceded this
narrow change; their shared path was left unchanged.

Actual canvas drag from `[1050,430]` to `[1350,430]` changed compass NW to NE and
rotated the view from the park path toward the arch. Pigeon Man, the sign and the
flock moved coherently in the camera view; no geometry detached. The final console
warnings/errors list was empty.

Overall result: PASS for the requested local playable simulator, with the visual
accuracy and device/performance limits above. No unresolved functional blocker was
found in these checks.
