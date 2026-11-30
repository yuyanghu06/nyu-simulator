# Compared chess rules and browser AI

- Local timestamp / acting role / milestone: 2026-11-30T14:46:40.858625-05:00 / researcher / chess mini-game
- Requested scope: Find a dependable rules library and a small opponent for the in-world game.
- Starting repository state: The northwest table had decorative pieces only.
- Work performed / changed files: Reviewed tagged package and license files and upstream documentation for chess.js, chessops, and Stockfish.js.
- Decisions: Use chess.js 1.4.0 with a local opponent that evaluates a candidate move and one reply.
- Checks and evidence: [chess.js package](https://raw.githubusercontent.com/jhlywa/chess.js/v1.4.0/package.json), [license](https://github.com/jhlywa/chess.js/blob/v1.4.0/LICENSE), [rules API](https://jhlywa.github.io/chess.js/), [chessops](https://github.com/niklasf/chessops), [Stockfish.js](https://github.com/nmrugg/stockfish.js/).
- Resulting state / acceptance: The chosen rules package has a BSD-2-Clause license and zero runtime dependencies.
- Remaining work and handoff: Build the seated game and verify it with actual browser input.
