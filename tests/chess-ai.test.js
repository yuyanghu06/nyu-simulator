import assert from "node:assert/strict";
import test from "node:test";
import { Chess } from "chess.js";
import { chooseChessMove } from "../src/chess-ai.js";

test("the park opponent chooses a legal reply and leaves the match intact", () => {
  const game = new Chess();
  for (const move of ["e4", "e5", "Nf3"]) game.move(move);
  const before = game.fen();
  const history = game.history();
  const legal = game.moves();

  const reply = chooseChessMove(game);
  assert.ok(legal.includes(reply.san));
  assert.equal(game.fen(), before);
  assert.deepEqual(game.history(), history);
  game.move(reply);
  assert.equal(game.turn(), "w");
});

test("the park opponent takes immediate mate and stops when the game is over", () => {
  const game = new Chess();
  for (const move of ["f3", "e5", "g4"]) game.move(move);

  const reply = chooseChessMove(game);
  assert.equal(reply.san, "Qh4#");
  game.move(reply);
  assert.ok(game.isCheckmate());
  assert.equal(chooseChessMove(game), null);
});
