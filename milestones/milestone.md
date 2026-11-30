# NYU campus simulator

Current update: [Campus HUD and lighting](campus-hud-and-lighting/info.md). Released as commit `392c861`. The public game uses one walking camera and a borderless minimap. It follows Washington Square’s sun and switches warm lighting and colored LEDs on at sunset. The tab reads NYU sim and uses the rounded torch. Chrome and all 14 tests passed, and the live assets match the tested build. [Published the campus HUD and New York lighting](history/2026-11-30_11-22-02-007068-orchestrator-published-campus-hud-and-new-york-lighting.md).

Previous update: [Title screen](title-screen/info.md). Released as commit `b7b1f1e`. Vercel is serving the white title, supplied torch and Jump in fades on the public domain. The live JavaScript, CSS and torch matched the tested local build. [Published the title screen update](history/2026-11-30_11-07-51-863371-orchestrator-published-title-screen-update.md).

Latest update: [Building façades and block-style trees](building-facades/info.md). Buildings now have windows that follow their mapped walls, and trees have solid block crowns. The façade builder uses the height of the nearby sidewalk to place doors. Independent Chrome checks, all 12 tests and the local production build passed. The evaluator accepted the changes. Vercel published commit `8f10dff` and the public game passed a Chrome walk. [Release record](history/2026-11-30_10-45-53-379633-orchestrator-published-building-and-tree-update.md).

Initial release: [Public Vercel release](vercel-release/info.md). The simulator is live at [nyu-simulator.vercel.app](https://nyu-simulator.vercel.app/), and the [GitHub repository](https://github.com/yuyanghu06/nyu-simulator) is public. Vercel first built commit `1b898fb` for this release. Chrome verified public loading and walking in the park. [Release record](history/2026-11-30_10-27-21-759399-orchestrator-public-vercel-release.md).

Latest completed milestone: [Street-level detail](street-level-detail/info.md). The park and streets now have textured pavement and grass, tree bark, mapped crosswalks, lamps, benches, planters and street fixtures. The fountain spray and ripples move, and both matcha carts face paved approaches. The ground sampler indexes the loaded triangles, and sun shadows are reused until lighting changes.

Final CI passed all eight behavior tests and the production build. Independent Chrome walks and an independent review passed. Final browser spot checks show the corrected grass and unobstructed pigeon flight, with an empty warnings and errors log. See [street-level verification](../docs/street-verification.md). The local preview is open at the fountain. Furniture locations are illustrative. Physical mobile devices and other browsers were outside this pass.

Goal: a playable Washington Square Park and surrounding NYU campus in a separate `Documents/nyu simulator` Git repository.
Active milestone: [Campus HUD and lighting](campus-hud-and-lighting/info.md).

## Implemented

- The façade pass adds masonry and fitted openings across 16 mapped tiles, detailed Bobst and Lipton entrances and window trim, and four NYU street plaques. The 23 reference color matches use published building materials. Other walls use the map’s local palette.

- A bounded static campus with 16 clipped city tiles, nine landmark destinations, real streets/park paths and source building positions, shapes and native colors.
- Lighting follows Washington Square’s sun. The sky changes from daylight through warm dusk into deep navy. Occupied windows, streetlights, arch uplights and colored entrance LEDs switch on at sunset. Building material colors are retained.
- Walking, running, jumping, drag camera, a borderless minimap with search and travel, touch movement and saved shirt color. The game uses one over-the-shoulder camera.
- Seven fictional encounters with 13 characters: two matcha carts, unhoused chess players, a corner resident, Stern finance students, park performers and Pigeon Man’s 22 animated birds.
- Stepped block canopies at 127 mapped park, garden and plaza tree positions, with matching small sidewalk trees.
- Overhead park boundary and 69 path centerlines from the same source data as the 3D world.

## Decisions and data boundaries

Original game code uses explicitly imported static NYU map assets and pure building constructors. Neither reference simulator’s shipped code/assets were copied. No Flock environment, credentials, backend, member data or real people photos were imported. No existing Flock source files or services were changed. Browser-local shirt color is the only saved player preference. The public repository and Vercel deployment were requested in the later release milestone.

## Verification

Final `npm run ci` passed all 14 tests, source formatting and the production build. Independent Chrome verified sunset switching without reload, the visible street and window lights, Kimmel LEDs, walking, jumping, drag camera, settings and map search and travel. Desktop and the 390×844 layout passed. The browser error log was empty. [Current browser evidence](history/2026-11-30_11-19-58-348486-tester-verified-the-sunset-and-walking-hud.md).

Independent review accepted the release. Earlier walk and interaction checks are in the [initial verification](../docs/verification.md).

## Limits and next action

The source buildings and new exterior details are architectural approximations. The original browser pass reported 24–29 fps. Each settled view in the later facade pass reported 60 fps on the test Mac. Physical touch hardware and other browsers remain untested. The production bundle has the normal large Three.js chunk warning. Map and model credits are included in the public release. Fonts load from Google Fonts.

The game is available at [nyu-simulator.vercel.app](https://nyu-simulator.vercel.app/). The existing local preview is running at http://127.0.0.1:5177/.

## Pass history

- [2026-11-30_08-52-18-131543-orchestrator-project-initialized](history/2026-11-30_08-52-18-131543-orchestrator-project-initialized.md)
- [2026-11-30_08-53-56-217887-researcher-reference-research](history/2026-11-30_08-53-56-217887-researcher-reference-research.md)
- [2026-11-30_08-53-56-217888-planner-map-reuse-plan](history/2026-11-30_08-53-56-217888-planner-map-reuse-plan.md)
- [2026-11-30_09-03-36-826678-coder-bounded-world-import](history/2026-11-30_09-03-36-826678-coder-bounded-world-import.md)
- [2026-11-30_09-03-36-826679-coder-fictional-street-scenes](history/2026-11-30_09-03-36-826679-coder-fictional-street-scenes.md)
- [2026-11-30_09-03-36-826680-orchestrator-player-and-interface](history/2026-11-30_09-03-36-826680-orchestrator-player-and-interface.md)
- [2026-11-30_09-06-17-112632-coder-foliage-and-scene-refinement](history/2026-11-30_09-06-17-112632-coder-foliage-and-scene-refinement.md)
- [2026-11-30_09-11-45-035140-orchestrator-reviewed-map-and-pigeon-fixes](history/2026-11-30_09-11-45-035140-orchestrator-reviewed-map-and-pigeon-fixes.md)
- [2026-11-30_09-12-53-326320-tester-independent-browser-and-behavior-pass](history/2026-11-30_09-12-53-326320-tester-independent-browser-and-behavior-pass.md)
- [2026-11-30_09-12-53-326321-evaluator-local-simulator-accepted](history/2026-11-30_09-12-53-326321-evaluator-local-simulator-accepted.md)
- [2026-11-30_09-12-53-326322-orchestrator-local-simulator-integrated](history/2026-11-30_09-12-53-326322-orchestrator-local-simulator-integrated.md)

- [Street-level planner pass](history/2026-11-30_09-51-03-494113-planner-street-level-baseline.md)

- [Street-level coder pass](history/2026-11-30_09-51-03-494114-coder-ground-and-street-detail.md)

- [Street detail tester result](history/2026-11-30_09-53-01-895090-tester-street-walkthrough-passed.md)
- [Street detail evaluator result](history/2026-11-30_09-53-01-895091-evaluator-street-detail-accepted.md)
- [Street detail orchestrator result](history/2026-11-30_09-53-01-895092-orchestrator-street-detail-integrated.md)

- [Building façade planner pass](history/2026-11-30_10-39-22-704520-planner-building-source-plan.md)
- [Building façade coder pass](history/2026-11-30_10-39-22-704521-coder-complete-facade-and-tree-pass.md)
- [Review finding on door height](history/2026-11-30_10-41-38-208807-evaluator-review-found-raised-entries.md)
- [Door-height correction](history/2026-11-30_10-43-24-858123-coder-align-context-doors-to-sidewalk.md)
- [Building and tree verification passed](history/2026-11-30_10-44-41-927206-tester-building-and-tree-checks-passed.md)
- [Accepted the corrected building and tree pass](history/2026-11-30_10-44-41-927207-evaluator-accepted-building-and-tree-pass.md)
- [Building and tree update released](history/2026-11-30_10-45-53-379633-orchestrator-published-building-and-tree-update.md)
- [Planned the title screen cleanup](history/2026-11-30_10-55-01-373675-planner-planned-title-screen-cleanup.md)
- [Simplified the title and added the torch](history/2026-11-30_10-56-22-607212-coder-simplified-title-and-added-torch.md)
- [Kept the title white through loading](history/2026-11-30_10-56-50-877352-coder-kept-title-white-through-loading.md)
- [Added a fade to Jump in](history/2026-11-30_10-57-28-924868-coder-faded-in-jump-in-button.md)
- [Verified the white title and button fade](history/2026-11-30_10-59-32-524434-tester-verified-white-title-and-button-fade.md)
- [Faded the white title into the campus](history/2026-11-30_10-59-54-646410-coder-faded-white-title-into-campus.md)
- [Verified the click fade and game entry](history/2026-11-30_11-02-09-924810-tester-verified-click-fade-and-game-entry.md)
- [Accepted the title screen update](history/2026-11-30_11-02-48-017854-evaluator-accepted-title-screen-update.md)
- [Completed the local title screen update](history/2026-11-30_11-02-48-134073-orchestrator-completed-local-title-screen-update.md)
- [Published the title screen update](history/2026-11-30_11-07-51-863371-orchestrator-published-title-screen-update.md)
- [Planned the walking HUD and browser tab](history/2026-11-30_11-08-39-317219-planner-planned-walking-hud-and-tab.md)
- [Compared ways to calculate New York sunlight](history/2026-11-30_11-09-13-009585-researcher-compared-new-york-sun-calculations.md)
- [Planned the sunset lights and sky](history/2026-11-30_11-10-01-474920-planner-planned-sunset-lights-and-sky.md)
- [Simplified the HUD and updated the browser tab](history/2026-11-30_11-12-21-903147-coder-simplified-hud-and-updated-browser-tab.md)
- [Adapted the façade check for lit windows](history/2026-11-30_11-13-19-810771-coder-adapted-door-test-for-lit-windows.md)
- [Implemented the Washington Square sun clock](history/2026-11-30_11-13-19-940453-coder-implemented-washington-square-sun-clock.md)
- [Implemented warm windows and LED fixtures](history/2026-11-30_11-15-36-063282-coder-implemented-warm-windows-and-leds.md)
- [Connected the solar clock and night fixtures](history/2026-11-30_11-15-36-249208-orchestrator-connected-solar-clock-and-night-fixtures.md)
- [Kept settings open after pressing Escape](history/2026-11-30_11-16-47-312662-orchestrator-kept-escape-settings-open.md)
- [Verified the sunset and walking HUD in Chrome](history/2026-11-30_11-19-58-348486-tester-verified-the-sunset-and-walking-hud.md)
- [Checked the borderless minimap on mobile](history/2026-11-30_11-20-50-437346-tester-verified-borderless-minimap-on-mobile.md)
- [Accepted the campus HUD and night lighting](history/2026-11-30_11-21-10-465536-evaluator-accepted-campus-hud-and-night-lighting.md)
- [Published the campus HUD and New York lighting](history/2026-11-30_11-22-02-007068-orchestrator-published-campus-hud-and-new-york-lighting.md)
