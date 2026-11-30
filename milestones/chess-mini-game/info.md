# In-world chess mini-game

The two original northwest park regulars keep their seats at their own table.
A third regular sits at a nearby matching table, across from an empty stool.
The player sits there and plays White against a basic computer opponent. The
camera goes directly over the physical board. The board takes mouse clicks
and touch taps. Chess.js supplies legal moves and match results.

Complete. Independent Chrome checks covered the original pair and new
table, desktop and phone controls, illegal moves, the opponent's replies,
checkmate, and standing to return to walking. Focused desktop Chrome confirmed
that the game releases the captured mouse when the player sits and captures it
again when the player stands. All 61 tests
and the build passed.

Browser evidence is in `artifacts/chess-mini-game/`. The `headed-focus/`,
`mobile/`, and `terminal/` folders hold screenshots and test results.

The combined release candidate builds on the public campus art and weather update
and passed all 63 tests.
Independent desktop and touch checks verified the combined build.
