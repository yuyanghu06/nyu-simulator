# NYU campus art

Redo the art style for every campus building and the local player, other
online players, encounter characters, and park visitors. Use
[Stanford Simulator's design notes](https://github.com/matthewyuart/stanford-simulator/blob/25970309eb785515170f3c34854df623cf026978/docs/STYLE-HANDOFF.md)
and the [quoted Berkeley clip](https://x.com/rikh1l/status/2127312116453687791)
to guide original work. Preserve the recognizable shapes and material colors
of real NYU buildings, the map locations, and normal gameplay.

Building work covers every mapped tile, the Fifth Avenue background, the
separate NYU building models, and Washington Square Arch. Character work
covers standing, walking, jumping and seated people, including other players.

Finish when matched Chrome images show the art changes, the tests and build
pass, and an independent review confirms walking, camera movement, map travel,
and all three character groups still work.

The independent review accepted the art after matched Chrome screenshots, a
tap-through on a 390-pixel emulated phone, and a two-browser game in a test
room. Building geometry, collision footprints and map arrivals matched the
original. All 58 tests and the build passed before integration.

With the published park and weather changes integrated, all 60 tests and the
compiled browser walkthrough passed. Clear skies, daytime rain, and night
lights were checked with the new art.

Status: live in GitHub main commit 4bb1215. Chrome verified the public game
with the new art, its normal walking and map controls, and live weather.
