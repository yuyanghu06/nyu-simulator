import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { Chess } from "chess.js";

export const CHESS_BOARD_Y = 0.99;
export const CHESS_SEAT_Z = 1;
const squareSize = 0.13;
const halfBoard = squareSize * 4;
const files = "abcdefgh";

const pieceHeights = {
  p: 0.078,
  n: 0.109,
  b: 0.117,
  r: 0.093,
  q: 0.126,
  k: 0.135,
};

function finish(color, emissiveIntensity = 0.28) {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity,
    roughness: 0.66,
  });
}

function polygon(points) {
  const [first, ...rest] = points;
  const shape = new THREE.Shape();
  shape.moveTo(...first);
  for (const point of rest) shape.lineTo(...point);
  shape.closePath();
  return shape;
}

function cap(points, height) {
  return new THREE.ExtrudeGeometry(polygon(points), {
    depth: 0.003,
    bevelEnabled: false,
  })
    .rotateX(-Math.PI / 2)
    .translate(0, height, 0);
}

function mergeParts(parts, groups = false) {
  const inputs = parts.map((part) => (part.index ? part.toNonIndexed() : part));
  const result = mergeGeometries(inputs, groups);
  parts.forEach((part, index) => {
    if (inputs[index] !== part) inputs[index].dispose();
    part.dispose();
  });
  return result;
}

function pieceGeometry(type) {
  const height = pieceHeights[type];
  const base = type === "p" ? 0.039 : 0.047;
  const profile = [
    [0, 0],
    [base * 0.92, 0],
    [base, 0.004],
    [base, 0.011],
    [base * 0.87, 0.016],
    [base * 0.94, 0.021],
    [base * 0.81, 0.026],
    [base * 0.5, 0.035],
    [base * 0.36, height - 0.032],
    [base * 0.63, height - 0.025],
    [base * 0.64, height - 0.019],
    [base * 0.49, height - 0.015],
    [0, height - 0.015],
  ];
  const parts = [
    new THREE.LatheGeometry(
      profile.map(([x, y]) => new THREE.Vector2(x, y)),
      16,
    ),
  ];
  let ornament;
  if (type === "p") {
    parts.push(
      new THREE.SphereGeometry(0.022, 12, 8).translate(0, height - 0.012, 0),
    );
    ornament = new THREE.CylinderGeometry(0.01, 0.011, 0.003, 10).translate(
      0,
      height + 0.009,
      0,
    );
  } else if (type === "n") {
    const horse = polygon([
      [-0.03, height - 0.023],
      [-0.012, height + 0.023],
      [0.006, height + 0.033],
      [0.014, height + 0.021],
      [0.034, height + 0.004],
      [0.031, height - 0.01],
      [0.009, height - 0.01],
      [0.004, height - 0.023],
    ]);
    parts.push(
      new THREE.ExtrudeGeometry(horse, { depth: 0.036, bevelEnabled: false })
        .rotateY(Math.PI / 2)
        .translate(-0.018, 0, 0),
    );
    ornament = cap(
      [
        [-0.021, -0.025],
        [-0.022, 0.017],
        [0.011, 0.03],
        [0.022, 0.018],
        [0.02, -0.006],
        [0.008, -0.006],
        [0.009, -0.024],
      ],
      height + 0.032,
    );
  } else if (type === "b") {
    parts.push(
      new THREE.SphereGeometry(0.026, 12, 8)
        .scale(0.87, 1.2, 0.94)
        .translate(0, height - 0.005, 0),
    );
    ornament = new THREE.BoxGeometry(0.011, 0.003, 0.04)
      .rotateY(Math.PI / 4)
      .translate(0, height + 0.026, 0);
  } else if (type === "r") {
    parts.push(
      new THREE.CylinderGeometry(0.032, 0.025, 0.026, 12).translate(
        0,
        height - 0.008,
        0,
      ),
    );
    const crenels = [];
    for (const x of [-0.019, 0.019]) {
      for (const z of [-0.019, 0.019]) {
        crenels.push(
          new THREE.BoxGeometry(0.015, 0.013, 0.015).translate(
            x,
            height + 0.011,
            z,
          ),
        );
      }
    }
    ornament = mergeParts(crenels);
  } else if (type === "q") {
    parts.push(
      new THREE.CylinderGeometry(0.031, 0.02, 0.027, 12).translate(
        0,
        height - 0.009,
        0,
      ),
    );
    ornament = cap(
      [
        [-0.023, -0.016],
        [-0.034, 0.022],
        [-0.013, 0.011],
        [0, 0.032],
        [0.013, 0.011],
        [0.034, 0.022],
        [0.023, -0.016],
      ],
      height + 0.005,
    );
  } else {
    parts.push(
      new THREE.CylinderGeometry(0.028, 0.022, 0.025, 12).translate(
        0,
        height - 0.008,
        0,
      ),
    );
    ornament = cap(
      [
        [-0.009, -0.031],
        [0.009, -0.031],
        [0.009, -0.009],
        [0.031, -0.009],
        [0.031, 0.009],
        [0.009, 0.009],
        [0.009, 0.031],
        [-0.009, 0.031],
        [-0.009, 0.009],
        [-0.031, 0.009],
        [-0.031, -0.009],
        [-0.009, -0.009],
      ],
      height + 0.005,
    );
  }
  return mergeParts([mergeParts(parts), ornament], true);
}

function addCoordinates(board, width) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const context = canvas.getContext("2d");
  context.fillStyle = "#f0dbb4";
  context.font = "600 18px sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  for (let i = 0; i < 8; i++) {
    const middle = ((squareSize * (i - 3.5)) / width + 0.5) * canvas.width;
    context.fillText(files[i], middle, canvas.width - 14);
    context.fillText(String(8 - i), 14, middle);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const coordinates = new THREE.Mesh(
    new THREE.PlaneGeometry(width, width),
    new THREE.MeshBasicMaterial({
      map: texture,
      toneMapped: false,
      transparent: true,
      depthWrite: false,
    }),
  );
  coordinates.rotation.x = -Math.PI / 2;
  coordinates.position.y = 0.002;
  board.add(coordinates);
}

export function createChessBoard(table) {
  const board = new THREE.Group();
  board.name = "Playable chessboard";
  board.position.y = CHESS_BOARD_Y;
  table.add(board);
  const width = 1.175;
  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(width, 0.016, width),
    finish("#5b4734"),
  );
  frame.position.y = -0.0075;
  frame.receiveShadow = true;
  board.add(frame);
  addCoordinates(board, width);

  const squares = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(squareSize, squareSize).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({
      emissive: "#352e25",
      emissiveIntensity: 0.35,
      roughness: 0.81,
    }),
    64,
  );
  squares.name = "Chess squares";
  squares.receiveShadow = true;
  board.add(squares);
  const cellColors = ["#dfcb9f", "#657461"].map(
    (value) => new THREE.Color(value),
  );
  const red = new THREE.Color("#bb6651");
  const selectedColor = new THREE.Color("#e6ae52");
  const recentColors = ["#d6ca79", "#929851"].map(
    (value) => new THREE.Color(value),
  );

  const hintFinishes = ["#775838", "#fae9af"].map(
    (color) => new THREE.MeshBasicMaterial({ color, toneMapped: false }),
  );
  const dot = new THREE.CircleGeometry(0.018, 16).rotateX(-Math.PI / 2);
  const ring = new THREE.RingGeometry(0.049, 0.056, 24).rotateX(-Math.PI / 2);
  const hints = [];
  const pieceBins = { w: {}, b: {} };
  const white = [finish("#f1e1ba", 0.42), finish("#795434", 0.32)];
  const black = [finish("#27272b"), finish("#dbab65", 0.46)];
  for (const type of Object.keys(pieceHeights)) {
    const geometry = pieceGeometry(type);
    for (const [color, material] of [
      ["w", white],
      ["b", black],
    ]) {
      const pieces = new THREE.InstancedMesh(geometry, material, 10);
      pieces.name = `Chess pieces ${color}${type}`;
      pieces.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      pieces.boundingSphere = new THREE.Sphere(
        new THREE.Vector3(0, 0.08, 0),
        0.78,
      );
      pieceBins[color][type] = pieces;
      board.add(pieces);
    }
  }

  const posed = new THREE.Object3D();
  for (let rank = 0; rank < 8; rank++) {
    for (let file = 0; file < 8; file++) {
      const index = rank * 8 + file;
      const x = (file - 3.5) * squareSize;
      const z = (rank - 3.5) * squareSize;
      posed.position.set(x, 0.001, z);
      posed.updateMatrix();
      squares.setMatrixAt(index, posed.matrix);
      const hint = new THREE.Mesh(dot, hintFinishes[(rank + file) % 2]);
      hint.position.set(x, 0.003, z);
      hint.visible = false;
      board.add(hint);
      hints.push(hint);
    }
  }
  const pieces = Object.values(pieceBins).flatMap((bins) =>
    Object.values(bins),
  );
  function draw(
    position,
    { selected, legal = [], lastMove, checkSquare } = {},
  ) {
    for (const bin of pieces) bin.count = 0;
    position.forEach((rank, rankIndex) => {
      rank.forEach((piece, file) => {
        const index = rankIndex * 8 + file;
        const square = files[file] + (8 - rankIndex);
        const shade = (rankIndex + file) % 2;
        let color = cellColors[shade];
        if (lastMove?.from === square || lastMove?.to === square)
          color = recentColors[shade];
        if (selected === square) color = selectedColor;
        if (checkSquare === square) color = red;
        squares.setColorAt(index, color);
        const hint = hints[index];
        hint.visible = legal.includes(square);
        if (hint.visible) hint.geometry = piece ? ring : dot;
        if (!piece) return;
        const bin = pieceBins[piece.color][piece.type];
        posed.position.set(hint.position.x, 0.003, hint.position.z);
        posed.rotation.y = piece.color === "w" ? 0 : Math.PI;
        posed.updateMatrix();
        bin.setMatrixAt(bin.count++, posed.matrix);
      });
    });
    squares.instanceColor.needsUpdate = true;
    for (const bin of pieces) bin.instanceMatrix.needsUpdate = true;
  }

  const raycaster = new THREE.Raycaster();
  const localRay = new THREE.Ray();
  const inverse = new THREE.Matrix4();
  const surface = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const hit = new THREE.Vector3();
  function pick(camera, ndc) {
    board.updateWorldMatrix(true, false);
    camera.updateMatrixWorld();
    raycaster.setFromCamera(ndc, camera);
    localRay
      .copy(raycaster.ray)
      .applyMatrix4(inverse.copy(board.matrixWorld).invert());
    if (!localRay.intersectPlane(surface, hit)) return null;
    const file = Math.floor((hit.x + halfBoard) / squareSize);
    const rank = Math.floor((hit.z + halfBoard) / squareSize);
    if (file < 0 || file >= 8 || rank < 0 || rank >= 8) return null;
    return files[file] + (8 - rank);
  }
  draw(new Chess().board());
  return { draw, pick };
}
