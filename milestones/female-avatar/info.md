# Female avatar

Add a Female choice to Customize and to the in-game Character settings.
The preview and player should change immediately. The browser should remember
the choice and other players should see it online. Existing saved colors and
default appearances should still load.

Status: verified in desktop and 390 px Chrome and in a local online-player rendering test.

Published in feature commit `5e54518`. Verified at the public game.

## Styling follow-up

Extend the visible hair from the crown past the shoulders on the Female avatar
and add subtle feminine details. The change passes when the regular preview,
the walking camera and the shared online model show the same cut, the existing
swatches recolor the full length, and saved choices still load.

Status: published in feature commit `90357d6`. Desktop and 390 px touch
Chrome confirmed the full hair color change, saved selection and walking
view at the public game. The regression, all 74 tests, the build and
independent review passed.

[Close views](../../artifacts/female-avatar-styling/live/live-hair-preview.png)
· [Walking view](../../artifacts/female-avatar-styling/live/desktop-walking.png)
· [Test evidence](../../artifacts/female-avatar-styling/tester/results.md)
