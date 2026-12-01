# Citi Bike stations and pedestrians

Add three in-game Citi Bike docks around Washington Square and the nearby NYU
buildings. Use E at a dock to borrow a bike and while riding to dismount.

While the rider moves forward, varied pedestrians should appear ahead and cross
clear mapped paving. Walking interactions, the existing bike controls, and the
tour of campus should still work. The bikes and pedestrians run inside the game.

Acceptance requires the normal bike and map controls in Chrome, visible and
reachable docks, forward riding with pedestrians, and walking after dismount.

The three stations are in the game at Washington Square Arch, Washington
Square South and Silver Center. The player has one active bike and can borrow
one at a dock. E follows the existing remappable interact setting. B still
calls the purple bike, and G still gets on or off the active bike.

Models, ground checks, formatting, 73 tests and the production build passed.
Independent desktop and phone play checks passed for map travel, bike pickup,
riding, E or touch dismount, and walking again. A second desktop ride showed
a different walker. Independent review accepted the finished local update.
The browser pictures and animation are in artifacts/citi-bike-stations/browser/.

The feature is live. [Public release check](../history/2026-11-30_19-47-53-868224-orchestrator-verified-the-clean-hud-release.md)
