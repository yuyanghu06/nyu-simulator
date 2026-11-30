# Campus visual polish

Improve the look of the playable NYU campus using Stanford Simulator and the
campus simulators linked in Matthew Yu's post as visual references. Build on
the existing NYU map, buildings, characters, and controls.

Finish with matched browser screenshots, a verified walkthrough, passing
project checks, an independent review, and a normal GitHub main push.

The reference uses warm sunlight and cool shade, layered tree shapes, and
haze behind recognizable landmarks. The linked X post quotes a Berkeley demo
showing those qualities from both elevated and walking-height views.

[Stanford design notes](https://github.com/matthewyuart/stanford-simulator/blob/25970309eb785515170f3c34854df623cf026978/docs/STYLE-HANDOFF.md)
· [Matthew Yu's post](https://x.com/matthewyuart/status/2127459644188819528)
· [Berkeley demo](https://x.com/rikh1l/status/2127312116453687791)

Implementation covers more varied block crowns, clearer warm daylight and
cool shade, a more defined sky and distant view, and gentle motion in the
existing grass. The mapped trunks, building materials, routes, and New York
daylight schedule stay in use. Tree and grass meshes keep their instanced
drawing so the update can be compared on the same device.

The first visual pass is complete and independently accepted. Matched Chrome
views showed varied crowns, clearer daylight, and rooted grass motion at the
same camera positions and draw counts. All 58 tests and the build passed.

The user added live clear, cloudy, foggy, rainy and snowy conditions before
the push. Open-Meteo provides basic model conditions for Washington Square
Park. The local New York clock still sets the sun and the night lights.

The fountain now reflects the current sky color and uses the actual sun
direction for its glints. Local Chrome verified live cloudy weather plus all
five conditions using controlled responses. Startup and movement worked
during a delayed request. Clear sky remains playable if the first request
fails. Rain or snow adds one drawing batch, hidden with reduced motion.

All 60 tests and the build passed. Independent review accepted the combined
release. Touch layout was checked with Chrome emulation.

Status: published in GitHub main at `4c5019a`. Vercel marked the production
deployment Ready. Public Chrome loaded the map, started play, received live
cloudy weather, and used the fountain map arrival without browser errors.

[Live simulator](https://nyu-simulator.vercel.app/) ·
[Release commit](https://github.com/yuyanghu06/nyu-simulator/commit/4c5019a2895534febd9aa2a6147ba7ad7c386773)
