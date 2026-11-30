import * as THREE from "three";
import { createCharacter, poseSeated } from "./characters.js";
import { CHESS_SEAT_Z, createChessBoard } from "./chess-board.js";

const palette = new Map();
function mat(color) {
  if (!palette.has(color))
    palette.set(
      color,
      new THREE.MeshStandardMaterial({ color, roughness: 0.85 }),
    );
  return palette.get(color);
}
function mesh(parent, geometry, color, x = 0, y = 0, z = 0) {
  const result = new THREE.Mesh(geometry, mat(color));
  result.position.set(x, y, z);
  result.castShadow = true;
  result.receiveShadow = true;
  parent.add(result);
  return result;
}
const box = (p, w, h, d, c, x, y, z) =>
  mesh(p, new THREE.BoxGeometry(w, h, d), c, x, y, z);
const cylinder = (p, r, h, c, x, y, z, top = r) =>
  mesh(p, new THREE.CylinderGeometry(top, r, h, 12), c, x, y, z);

function addFloatingText(parent, lines, height, scale) {
  const lineHeight = 64;
  const padding = 12;
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = lines.length * lineHeight + padding * 2;
  const context = canvas.getContext("2d");
  context.fillStyle = "#fff";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.shadowColor = "#000c";
  context.shadowBlur = 6;
  context.shadowOffsetY = 2;
  lines.forEach((line, i) => {
    context.font = `${i === 0 ? "700 58" : "500 48"}px sans-serif`;
    context.fillText(
      line,
      canvas.width / 2,
      padding + (i + 0.5) * lineHeight,
      canvas.width - 2 * padding,
    );
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const text = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: texture,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    }),
  );
  text.center.set(0.5, 0);
  text.position.y = height;
  const pixelsPerMeter = 200;
  text.scale.set(
    (canvas.width / pixelsPerMeter) * scale,
    (canvas.height / pixelsPerMeter) * scale,
    1,
  );
  parent.add(text);
  return text;
}

function character(parent, options, x, z, rotation = 0, y = 0) {
  const person = createCharacter(options);
  person.position.set(x, y, z);
  person.rotation.y = rotation;
  parent.add(person);
  return person;
}
function cup(parent, x, y, z) {
  cylinder(parent, 0.09, 0.23, "#c9e0a9", x, y, z, 0.105);
  cylinder(parent, 0.106, 0.018, "#f1eee3", x, y + 0.12, z);
  cylinder(parent, 0.009, 0.22, "#e5dfca", x + 0.02, y + 0.21, z);
}
function stool(parent, x, z) {
  cylinder(parent, 0.32, 0.1, "#70685d", x, 0.53, z);
  cylinder(parent, 0.12, 0.5, "#575b57", x, 0.25, z);
}

function createCafe(root, characters, { color = "#8ba979" } = {}) {
  box(root, 3.8, 1.05, 1.4, color, 0, 0.7, 0);
  box(root, 4, 0.12, 1.65, "#eadcc2", 0, 1.29, 0);
  for (const x of [-1.65, 1.65]) {
    cylinder(root, 0.045, 2.8, "#334f43", x, 1.4, -0.5);
    for (const z of [-0.45, 0.45]) {
      const wheel = cylinder(root, 0.23, 0.12, "#34383b", x, 0.25, z);
      wheel.rotation.z = Math.PI / 2;
    }
  }
  box(root, 4.5, 0.13, 2.5, "#c9d7a0", 0, 2.9, 0);
  for (let i = 0; i < 9; i++)
    box(root, 0.25, 0.14, 2.55, "#f4f0d9", -2 + i * 0.5, 2.93, 0);
  box(root, 0.3, 0.2, 0.18, "#363c38", 1.25, 1.48, 0.2);
  for (const x of [-1, -0.45, 0.1]) cup(root, x, 1.47, 0.15);
  const barista = character(
    root,
    {
      shirt: "#a5bd87",
      pants: "#e8dfce",
      hat: "cap",
      outfit: "apron",
      hairStyle: "crop",
    },
    0.5,
    -1.2,
    0,
  );
  characters.push(barista);
  const customer = character(
    root,
    {
      shirt: "#e9c2ae",
      hair: "#6c4433",
      pants: "#ddd6c7",
      hairStyle: "bob",
      outfit: "sweater",
    },
    1,
    2.1,
    Math.PI,
  );
  cup(customer, 0.33, 1.01, 0.21);
  characters.push(customer);
}

function chessFurniture(root) {
  cylinder(root, 0.16, 0.82, "#777b71", 0, 0.41, 0);
  box(root, 1.25, 0.13, 1.25, "#c7c2ad", 0, 0.91, 0);
  for (const z of [-CHESS_SEAT_Z, CHESS_SEAT_Z]) stool(root, 0, z);
}

function createChess(root, characters) {
  chessFurniture(root);
  const square = 0.13;
  for (let x = 0; x < 8; x++)
    for (let z = 0; z < 8; z++) {
      box(
        root,
        square,
        0.012,
        square,
        (x + z) % 2 ? "#5e6458" : "#e7e1cb",
        (x - 3.5) * square,
        0.984,
        (z - 3.5) * square,
      );
      if (
        z === 1 ||
        z === 6 ||
        (z === 0 && x % 2 === 0) ||
        (z === 7 && x % 2)
      ) {
        const color = z < 2 ? "#ead9b0" : "#383a35";
        cylinder(
          root,
          0.038,
          0.07,
          color,
          (x - 3.5) * square,
          1.03,
          (z - 3.5) * square,
          0.025,
        );
        mesh(
          root,
          new THREE.SphereGeometry(0.03, 6, 6),
          color,
          (x - 3.5) * square,
          1.08,
          (z - 3.5) * square,
        );
      }
    }
  const host = {
    shirt: "#767057",
    hair: "#a4a09a",
    pants: "#484b47",
    hat: "beanie",
    hairStyle: "crop",
  };
  const a = character(root, host, 0, -CHESS_SEAT_Z);
  const b = character(
    root,
    {
      shirt: "#887b80",
      skin: "#724c37",
      hair: "#c5bcb2",
      pants: "#3b4541",
      outfit: "sweater",
    },
    0,
    CHESS_SEAT_Z,
    Math.PI,
  );
  box(root, 0.7, 0.6, 0.45, "#635e53", -1.9, 0.3, -0.6);

  const table = new THREE.Group();
  table.name = "Play chess table";
  table.position.x = 2.65;
  root.add(table);
  chessFurniture(table);
  const opponent = character(table, host, 0, -CHESS_SEAT_Z);
  for (const person of [a, b, opponent]) {
    poseSeated(person);
    person.userData.activity = "chess";
    characters.push(person);
  }
  return { root: table, board: createChessBoard(table), opponent };
}

function createPerformers(root, characters) {
  const guitarist = character(
    root,
    {
      shirt: "#d6a66c",
      pants: "#875d6a",
      hair: "#795334",
      hat: "cap",
      hairStyle: "bob",
    },
    -1,
    0,
    0.3,
  );
  guitarist.userData.activity = "guitar";
  guitarist.userData.rightArm.rotation.set(-1.51, 0, -0.16);
  guitarist.userData.leftArm.rotation.set(-0.82, 0, 0.33);
  const guitar = new THREE.Group();
  guitar.position.set(0, 0.9, 0.36);
  guitar.rotation.z = -0.45;
  const body = mesh(guitar, new THREE.SphereGeometry(0.27, 12, 8), "#b87d42");
  body.scale.set(1, 1.25, 0.29);
  const upper = mesh(
    guitar,
    new THREE.SphereGeometry(0.2, 12, 8),
    "#b87d42",
    0,
    0.28,
    0,
  );
  upper.scale.set(1, 1, 0.35);
  box(guitar, 0.075, 0.65, 0.06, "#61452f", 0, 0.65, 0);
  const hole = cylinder(guitar, 0.075, 0.012, "#362a25", 0, 0.11, 0.08);
  hole.rotation.x = Math.PI / 2;
  guitarist.add(guitar);
  characters.push(guitarist);
  const dancer = character(
    root,
    {
      shirt: "#aa7ac5",
      pants: "#d18a68",
      skin: "#9a6144",
      hair: "#30252b",
      outfit: "sweater",
      hairStyle: "bob",
    },
    1.2,
    0.2,
    -0.5,
  );
  dancer.userData.performer = true;
  dancer.userData.activity = "hoop";
  characters.push(dancer);
  const hoop = new THREE.Mesh(
    new THREE.TorusGeometry(0.62, 0.025, 5, 40),
    mat("#ddc580"),
  );
  hoop.rotation.x = Math.PI / 2;
  hoop.position.y = 0.94;
  for (const angle of [0, 2.1, 4.2]) {
    const stripe = new THREE.Mesh(
      new THREE.TorusGeometry(0.62, 0.027, 5, 4, 0.28),
      mat("#965076"),
    );
    stripe.rotation.z = angle;
    hoop.add(stripe);
  }
  dancer.add(hoop);
  dancer.userData.hoop = hoop;
  box(root, 0.8, 0.12, 0.5, "#4d4546", -0.4, 0.1, 1.8);
  for (let i = 0; i < 5; i++)
    cylinder(
      root,
      0.05,
      0.015,
      "#d7bc76",
      -0.6 + i * 0.1,
      0.17,
      1.7 + (i % 2) * 0.15,
    );
}

function createFinance(root, characters) {
  for (const [i, x] of [-1, 0, 1].entries()) {
    const person = character(
      root,
      {
        shirt: ["#263345", "#414449", "#394b52"][i],
        skin: ["#bd8b68", "#80533d", "#e2ad8c"][i],
        suit: true,
        hair: "#30282a",
        hairStyle: ["crop", "swept", "bob"][i],
      },
      x * 1.2,
      i % 2,
      x * -0.55,
    );
    cup(person, -0.33, 0.97, 0.16);
    characters.push(person);
  }
}

function createResident(root, characters) {
  const person = character(
    root,
    {
      shirt: "#81887b",
      pants: "#655d54",
      hair: "#9b9990",
      hat: "beanie",
      outfit: "hoodie",
    },
    0,
    0,
    0.45,
  );
  characters.push(person);
  box(root, 0.85, 0.65, 0.6, "#4a514a", -1.3, 0.4, -0.5);
  const roll = cylinder(root, 0.24, 0.95, "#aca796", -1.3, 0.95, -0.5);
  roll.rotation.z = Math.PI / 2;
  cylinder(root, 0.1, 0.18, "#e0d3b9", 0.8, 0.1, 0.7);
}

function createPigeon() {
  const bird = new THREE.Group();
  const body = mesh(
    bird,
    new THREE.SphereGeometry(0.15, 8, 6),
    "#859197",
    0,
    0.18,
    0,
  );
  body.scale.set(0.75, 0.9, 1.35);
  mesh(bird, new THREE.SphereGeometry(0.085, 8, 6), "#677d7c", 0, 0.32, 0.13);
  const beak = mesh(
    bird,
    new THREE.ConeGeometry(0.025, 0.09, 5),
    "#d5b27f",
    0,
    0.31,
    0.23,
  );
  beak.rotation.x = Math.PI / 2;
  const wings = [];
  for (const side of [-1, 1]) {
    const wing = new THREE.Group();
    wing.position.set(side * 0.1, 0.21, 0);
    box(wing, 0.26, 0.025, 0.23, "#64717c", side * 0.1, 0, -0.025);
    bird.add(wing);
    wings.push(wing);
    cylinder(bird, 0.009, 0.1, "#b77c73", side * 0.05, 0.06, 0);
  }
  bird.userData.wings = wings;
  return bird;
}

export {
  createCafe,
  createChess,
  createPerformers,
  createFinance,
  createResident,
  createPigeon,
  character,
  addFloatingText,
  box,
};
