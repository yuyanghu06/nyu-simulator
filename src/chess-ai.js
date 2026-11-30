const pieceValue = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
const mateValue = 100000;

function placement(piece, square, color) {
  const file = square.charCodeAt(0) - 97;
  const rank = Number(square[1]) - 1;
  const middle = 7 - Math.abs(file - 3.5) - Math.abs(rank - 3.5);
  if (piece === "p") {
    const advance = color === "w" ? rank : 7 - rank;
    return advance * 5 + middle * 4;
  }
  if (piece === "n" || piece === "b") return middle * 8;
  return 0;
}

function moveGain(move) {
  const piece = move.promotion ?? move.piece;
  const material =
    (pieceValue[move.captured] ?? 0) +
    pieceValue[piece] -
    pieceValue[move.piece];
  return (
    material +
    placement(piece, move.to, move.color) -
    placement(move.piece, move.from, move.color) +
    (move.san.endsWith("+") ? 10 : 0)
  );
}

/** Look one reply ahead so the regular can make trades and avoid obvious traps. */
export function chooseChessMove(game) {
  if (game.isGameOver()) return null;
  const moves = game.moves({ verbose: true });
  const mate = moves.find((move) => move.san.endsWith("#"));
  if (mate) return mate;

  const initialBalance = game
    .board()
    .flat()
    .reduce((sum, piece) => {
      if (!piece) return sum;
      const value =
        pieceValue[piece.type] +
        placement(piece.type, piece.square, piece.color);
      return sum + (piece.color === game.turn() ? value : -value);
    }, 0);
  let choice = null;
  let best = -Infinity;
  for (const move of moves) {
    game.move(move);
    const replies = game.moves({ verbose: true });
    const bestReply = replies.reduce(
      (value, reply) =>
        Math.max(value, reply.san.endsWith("#") ? mateValue : moveGain(reply)),
      -Infinity,
    );
    const score =
      !replies.length ||
      game.isInsufficientMaterial() ||
      game.isThreefoldRepetition() ||
      game.isDrawByFiftyMoves()
        ? 0
        : initialBalance + moveGain(move) - bestReply;
    game.undo();
    if (score > best) {
      best = score;
      choice = move;
    }
  }
  return choice;
}
