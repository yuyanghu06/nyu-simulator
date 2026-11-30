import * as THREE from "three";
import { Chess } from "chess.js";
import { chooseChessMove } from "./chess-ai.js";
import { CHESS_BOARD_Y, CHESS_SEAT_Z } from "./chess-board.js";

export function createChessSession({ table, canvas, hud, player, onActivity }) {
  const game = new Chess();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.05, 35);
  const { root, board, label } = table;
  const center = root.localToWorld(new THREE.Vector3(0, CHESS_BOARD_Y, 0.04));
  const seat = root.localToWorld(new THREE.Vector3(0, 0, CHESS_SEAT_Z));
  const viewPosition = new THREE.Vector3();
  const pointer = new THREE.Vector2();
  camera.up.set(0, 0, -1).transformDirection(root.matrixWorld);

  const controls = hud.querySelector("#chess-controls");
  const status = controls.querySelector("#chess-status");
  const hint = controls.querySelector("#chess-hint");
  const promotion = controls.querySelector("#chess-promotion");
  const walkLabel = canvas.getAttribute("aria-label");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let active = false;
  let startedAt = 0;
  let replyAt = Infinity;
  let selected;
  let legal = [];
  let promotions = [];
  let lastMove;

  function resize() {
    const aspect = canvas.clientWidth / canvas.clientHeight;
    const halfHeight = Math.max(1.27, 0.7 / aspect);
    camera.left = -halfHeight * aspect;
    camera.right = halfHeight * aspect;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.updateProjectionMatrix();
  }

  function updateCamera(now) {
    const progress = reducedMotion.matches
      ? 1
      : THREE.MathUtils.clamp((now - startedAt) / 540, 0, 1);
    const tilt = 2.1 * (1 - progress) ** 3;
    viewPosition.set(0, CHESS_BOARD_Y + 3.3, 0.04 + tilt);
    camera.position.copy(root.localToWorld(viewPosition));
    camera.lookAt(center);
    camera.updateMatrixWorld();
  }

  function turnStatus() {
    if (game.isCheckmate())
      return game.turn() === "b"
        ? "Checkmate. You win."
        : "Checkmate. Black wins.";
    if (game.isStalemate()) return "Draw by stalemate.";
    if (game.isDraw()) return "Draw.";
    if (promotions.length) return "Promote your pawn";
    if (game.turn() === "b") return "Black is thinking…";
    return game.inCheck() ? "Your king is in check" : "Your move · White";
  }

  function redraw() {
    const position = game.board();
    const checkSquare = game.inCheck()
      ? position
          .flat()
          .find((piece) => piece?.type === "k" && piece.color === game.turn())
          ?.square
      : undefined;
    board.draw(position, {
      selected,
      legal: legal.map((move) => move.to),
      lastMove,
      checkSquare,
    });
    status.textContent = turnStatus();
    hint.hidden = Boolean(lastMove);
    promotion.hidden = promotions.length === 0;
  }

  function clearSelection() {
    selected = undefined;
    legal = [];
    promotions = [];
  }

  function play(move) {
    lastMove = game.move(move);
    clearSelection();
    replyAt =
      game.turn() === "b" && !game.isGameOver()
        ? performance.now() + 360
        : Infinity;
    redraw();
  }

  function leave() {
    if (!active) return;
    active = false;
    replyAt = Infinity;
    game.reset();
    board.draw(game.board());
    label.visible = true;
    controls.hidden = true;
    delete hud.dataset.chess;
    canvas.setAttribute("aria-label", walkLabel);
    player.stand();
    onActivity(false);
  }

  canvas.addEventListener("click", (event) => {
    if (
      !active ||
      game.turn() !== "w" ||
      game.isGameOver() ||
      promotions.length
    )
      return;
    const bounds = canvas.getBoundingClientRect();
    pointer.set(
      ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
      1 - ((event.clientY - bounds.top) / bounds.height) * 2,
    );
    const square = board.pick(camera, pointer);
    if (!square) return;
    const choices = legal.filter((move) => move.to === square);
    if (choices.length === 1) {
      play(choices[0]);
      return;
    }
    if (choices.length > 1) promotions = choices;
    else if (game.get(square)?.color === "w" && square !== selected) {
      selected = square;
      legal = game.moves({ square, verbose: true });
    } else clearSelection();
    redraw();
  });

  promotion.addEventListener("click", (event) => {
    const piece = event.target.closest("[data-promotion]")?.dataset.promotion;
    const move = promotions.find((choice) => choice.promotion === piece);
    if (active && move) play(move);
  });
  controls.querySelector("#chess-stand").addEventListener("click", leave);

  return {
    camera,
    get active() {
      return active;
    },
    resize,
    start() {
      if (active) return;
      active = true;
      startedAt = performance.now();
      clearSelection();
      lastMove = undefined;
      player.sit(seat.toArray(), Math.atan2(-camera.up.x, -camera.up.z));
      label.visible = false;
      controls.hidden = false;
      hud.dataset.chess = "";
      canvas.setAttribute(
        "aria-label",
        "Chessboard. Click or tap a white piece, then its destination.",
      );
      resize();
      updateCamera(startedAt);
      redraw();
      onActivity(true);
    },
    leave,
    update(now) {
      if (!active) return;
      updateCamera(now);
      if (now < replyAt) return;
      const move = chooseChessMove(game);
      if (move) play(move);
      else replyAt = Infinity;
    },
  };
}
