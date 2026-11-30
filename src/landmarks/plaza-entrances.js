import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import {
  dressCourantTower,
  dressKaufmanRotunda,
  isOldRotundaPane,
} from "./gould-plaza-building-faces.js";

// The doors meet Gould Plaza in the same west-to-east frame as its raised paving.
const east = new THREE.Vector3(0.84055, 0, 0.54173).normalize();
const north = new THREE.Vector3(east.z, 0, -east.x);
const plazaFrame = new THREE.Matrix4()
  .makeBasis(east, new THREE.Vector3(0, 1, 0), north.clone().negate())
  .setPosition(98.137, 0, 174.033);
const toPlaza = plazaFrame.clone().invert();
const sternFloor = 3.055;
const sternSoffit = 8.92;
const centerZ = 22.646;

function makeEntrance(root, name) {
  root.updateMatrixWorld(true);
  const group = new THREE.Group();
  group.name = name;
  group.matrix.multiplyMatrices(root.matrixWorld.clone().invert(), plazaFrame);
  group.matrixAutoUpdate = false;
  const batches = new Map();
  const grounds = [];
  function add(geometry, color, ground = false) {
    const key = ground ? `${color}:ground` : color;
    if (!batches.has(key)) batches.set(key, { color, ground, shapes: [] });
    const plain = geometry.index ? geometry.toNonIndexed() : geometry;
    if (plain !== geometry) geometry.dispose();
    plain.deleteAttribute("uv");
    batches.get(key).shapes.push(plain);
  }
  function box(x, y, z, depth, height, width, color, ground = false) {
    const geometry = new THREE.BoxGeometry(depth, height, width);
    geometry.translate(x, y, z);
    add(geometry, color, ground);
  }
  function face(a, b, c, d, color, ground = false) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute([a, b, c, a, c, d].flat(), 3),
    );
    geometry.computeVertexNormals();
    add(geometry, color, ground);
  }
  function cylinder(x, z, bottom, top, radius, color) {
    const shape = new THREE.CylinderGeometry(radius, radius, top - bottom, 12);
    shape.translate(x, (top + bottom) / 2, z);
    add(shape, color);
  }
  function letter(path, low, high, lines, ink, width = 1024) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = lines.length === 1 ? 112 : 192;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const [i, line] of lines.entries()) {
      ctx.font = line.font;
      ctx.fillText(
        line.text,
        width / 2,
        ((i + 0.5) / lines.length) * canvas.height,
        width - 44,
      );
    }
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;

    const distances = [0];
    for (let i = 1; i < path.length; i++) {
      const [px, pz] = path[i - 1];
      const [x, z] = path[i];
      distances.push(distances[i - 1] + Math.hypot(x - px, z - pz));
    }
    const positions = [];
    const uv = [];
    const indices = [];
    for (const [i, [x, z]] of path.entries()) {
      positions.push(x, low, z, x, high, z);
      const u = distances[i] / distances.at(-1);
      uv.push(u, 0, u, 1);
      if (i) {
        const j = 2 * i;
        indices.push(j - 2, j - 1, j, j, j - 1, j + 1);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(positions, 3),
    );
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geometry.setIndex(indices);
    const material = new THREE.MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = `${name} lettering`;
    group.add(mesh);
  }
  function finish() {
    for (const [key, { color, ground, shapes }] of batches) {
      const geometry = mergeGeometries(shapes);
      for (const shape of shapes) shape.dispose();
      const material = new THREE.MeshStandardMaterial({
        color,
        roughness: 0.8,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.name = ground ? `${name} paving` : `${name} ${key}`;
      group.add(mesh);
      if (ground) grounds.push(mesh);
    }
    root.add(group);
    root.userData.entranceGround = grounds;
  }
  return { box, face, cylinder, letter, finish };
}

// Open the vestibule and clear away the old upper glass fins.
function openSternBase(source) {
  const geometry = source.geometry.index
    ? source.geometry.toNonIndexed()
    : source.geometry.clone();
  const position = geometry.attributes.position;
  const colors = geometry.attributes.color;
  const localToPlaza = toPlaza.clone().multiply(source.matrixWorld);
  const plazaToLocal = localToPlaza.clone().invert();
  const points = Array.from({ length: 3 }, () => new THREE.Vector3());
  const edge = new Map();
  const retained = [];
  const base = 2.89;
  const ceiling = 22.03;
  for (let i = 0; i < position.count; i += 3) {
    if ([i, i + 1, i + 2].every((j) => isOldRotundaPane(colors, j))) continue;
    retained.push(i, i + 1, i + 2);
    for (let j = 0; j < 3; j++) {
      points[j].fromBufferAttribute(position, i + j).applyMatrix4(localToPlaza);
    }
    if (
      !points.every(
        ({ x, z }) => x > -0.015 && x < 9.2 && z > 13.63 && z < 31.66,
      ) ||
      Math.abs(Math.min(...points.map(({ y }) => y)) - base) > 0.012 ||
      Math.abs(Math.max(...points.map(({ y }) => y)) - ceiling) > 0.02
    ) {
      continue;
    }
    for (const [j, point] of points.entries()) {
      if (Math.abs(point.y - base) > 0.012) continue;
      edge.set(point.z.toFixed(3), [point.x, point.z]);
      const upper = point.setY(sternSoffit).applyMatrix4(plazaToLocal);
      position.setXYZ(i + j, upper.x, upper.y, upper.z);
    }
  }
  geometry.setIndex(retained);
  const curve = [...edge.values()].sort((a, b) => a[1] - b[1]);
  if (curve.length < 30 || curve.at(-1)[1] - curve[0][1] < 17.8) {
    geometry.dispose();
    throw new Error("Stern: rotunda entrance wall does not match its source");
  }
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  source.geometry.dispose();
  source.geometry = geometry;
  return curve;
}

function curveX(curve, z) {
  const index = curve.findIndex(([, vertex]) => vertex >= z);
  if (index <= 0) return curve[index < 0 ? curve.length - 1 : 0][0];
  const [ax, az] = curve[index - 1];
  const [bx, bz] = curve[index];
  return THREE.MathUtils.lerp(ax, bx, (z - az) / (bz - az));
}

function sternDoors(make, front) {
  const { box, face, cylinder } = make;
  const stone = "#b9b5a9";
  const lightStone = "#c9c5b8";
  const soffit = "#908d82";
  const frame = "#343634";
  const base = "#57534d";
  const glass = ["#39494c", "#4c5a59", "#445250"];
  const lower = sternFloor - 0.045;
  const upper = sternSoffit + 0.025;
  const back = (z) =>
    front(z) - 0.33 * Math.max(0, 1 - ((z - centerZ) / 9) ** 4);
  const from = 13.669;
  const to = 31.621;
  const cuts = Array.from({ length: 19 }, (_, i) =>
    THREE.MathUtils.lerp(from, to, i / 18),
  );
  for (let i = 0; i < cuts.length - 1; i++) {
    const a = cuts[i];
    const b = cuts[i + 1];
    const x0 = back(a);
    const x1 = back(b);
    const isDoor = i >= 6 && i < 12;
    const pane = glass[i % glass.length];
    face([x0, lower, a], [x0, upper, a], [x1, upper, b], [x1, lower, b], pane);
    box(x0 + 0.03, (lower + upper) / 2, a, 0.13, upper - lower, 0.085, frame);
    for (const [height, size] of [
      [3.35, 0.17],
      [5.88, 0.11],
      [8.52, 0.13],
    ]) {
      // Each short rail follows the same chord as its glass.
      const shift = size / 2;
      face(
        [x0 + 0.065, height - shift, a],
        [x0 + 0.065, height + shift, a],
        [x1 + 0.065, height + shift, b],
        [x1 + 0.065, height - shift, b],
        frame,
      );
    }
    const doorZ = (a + b) / 2;
    const doorX = (x0 + x1) / 2;
    if (isDoor) {
      // A lower door frame, contrasting pull and bronze kick plate separate
      // the visitor doors from the full-height side lights.
      box(doorX + 0.077, 4.61, doorZ, 0.09, 2.5, 0.047, base);
      box(
        doorX + 0.13,
        4.23,
        doorZ + (i % 2 ? -0.16 : 0.16),
        0.12,
        0.31,
        0.037,
        "#bbb09a",
      );
      face(
        [x0 + 0.071, lower + 0.12, a + 0.07],
        [x0 + 0.071, lower + 0.31, a + 0.07],
        [x1 + 0.071, lower + 0.31, b - 0.07],
        [x1 + 0.071, lower + 0.12, b - 0.07],
        base,
      );
    }
  }
  const edgeA = back(from);
  const edgeB = back(to);
  face(
    [edgeA, lower, from],
    [edgeA, upper, from],
    [front(from), upper, from],
    [front(from), lower, from],
    stone,
  );
  face(
    [edgeB, lower, to],
    [edgeB, upper, to],
    [front(to), upper, to],
    [front(to), lower, to],
    stone,
  );

  for (const z of [16.6, 18.8, 21.24, 24.05, 26.49, 28.69]) {
    const onCurveX = front(z);
    const radius = Math.hypot(onCurveX, z - centerZ);
    const scale = (radius - 0.34) / radius;
    const x = onCurveX * scale;
    const columnZ = centerZ + (z - centerZ) * scale;
    cylinder(x, columnZ, lower, upper, 0.225, stone);
    cylinder(x, columnZ, lower, lower + 0.25, 0.237, base);
    cylinder(x, columnZ, upper - 0.16, upper + 0.025, 0.247, lightStone);
  }

  // Span the original lip into the recess, with the same slight rise as
  // the adjoining court. The top is sampled as part of the walking ground.
  const thresholdY = (x) => 2.93 + (x / 60) * (3.752 - 2.89) + 0.011;
  const returnAt = (x, z) => [x, thresholdY(x), z];
  for (let i = 0; i < cuts.length - 1; i++) {
    const a = cuts[i];
    const b = cuts[i + 1];
    const x0 = front(a);
    const x1 = front(b);
    face(
      returnAt(back(a), a),
      returnAt(back(b), b),
      returnAt(x1 + 0.48, b),
      returnAt(x0 + 0.48, a),
      "#b3ab9b",
      true,
    );
    face(
      [back(a), sternSoffit, a],
      [x0 + 0.05, sternSoffit, a],
      [x1 + 0.05, sternSoffit, b],
      [back(b), sternSoffit, b],
      soffit,
    );
  }
}

export function polishSternEntrance(root) {
  const curve = openSternBase(root.children[0]);
  const front = (z) => curveX(curve, z);
  const make = makeEntrance(root, "Stern plaza entrance");
  sternDoors(make, front);
  dressKaufmanRotunda(make, curve, front);
  const curvedBand = (low, high, offset, color) => {
    for (let i = 1; i < curve.length; i++) {
      const [xa, za] = curve[i - 1];
      const [xb, zb] = curve[i];
      make.face(
        [xa + offset, low, za],
        [xa + offset, high, za],
        [xb + offset, high, zb],
        [xb + offset, low, zb],
        color,
      );
    }
  };
  curvedBand(sternSoffit - 0.13, 9.21, 0.036, "#c4c0b4");
  curvedBand(9.21, 9.29, 0.046, "#8f8a80");
  curvedBand(11.43, 12.34, 0.045, "#d1ccc0");
  curvedBand(11.42, 11.48, 0.063, "#a7a193");
  curvedBand(12.26, 12.36, 0.063, "#a7a193");
  // The rotunda's lower ring of windows sits between the entrance soffit
  // and the existing slanted upper glazing.
  for (let i = 0; i < 18; i++) {
    const a = 14.35 + i * 0.917;
    const b = a + 0.87;
    const pane = curve.filter(([, z]) => z > a && z < b);
    const sequence = [[front(a), a], ...pane, [front(b), b]];
    for (let j = 1; j < sequence.length; j++) {
      const [xa, za] = sequence[j - 1];
      const [xb, zb] = sequence[j];
      make.face(
        [xa + 0.022, 9.34, za],
        [xa + 0.022, 11.41, za],
        [xb + 0.022, 11.41, zb],
        [xb + 0.022, 9.34, zb],
        i % 4 === 0 ? "#657676" : "#465655",
      );
    }
  }
  const phrase = curve
    .filter(([, z]) => z > 16.5 && z < 28.8)
    .map(([x, z]) => [x + 0.07, z])
    .reverse();
  make.letter(
    phrase,
    11.54,
    12.27,
    [{ text: "LEONARD N. STERN SCHOOL OF BUSINESS", font: "600 62px Georgia" }],
    "#3f3d37",
  );
  const headingFrom = 19.3;
  const headingTo = 26;
  const nameCurve = curve
    .filter(([, z]) => z > headingFrom && z < headingTo)
    .map(([x, z]) => [x + 0.018, z])
    .reverse();
  for (let i = 1; i < nameCurve.length; i++) {
    const [x0, z0] = nameCurve[i - 1];
    const [x1, z1] = nameCurve[i];
    make.face(
      [x0, 5.91, z0],
      [x0, 6.57, z0],
      [x1, 6.57, z1],
      [x1, 5.91, z1],
      "#a7a092",
    );
    for (const y of [5.91, 6.57])
      make.face(
        [x0, y, z0],
        [x1, y, z1],
        [x1 - 0.36, y, z1],
        [x0 - 0.36, y, z0],
        "#a7a092",
      );
  }
  make.letter(
    nameCurve.map(([x, z]) => [x + 0.022, z]),
    5.93,
    6.55,
    [{ text: "HENRY KAUFMAN MANAGEMENT CENTER", font: "600 54px Georgia" }],
    "#3d3935",
  );
  make.finish();
}

export function polishCourantEntrance(root) {
  const make = makeEntrance(root, "Courant Mercer entrance");
  const { box, face, letter } = make;
  const brick = "#846d5e";
  const trim = "#aa9784";
  const bronze = "#594a40";
  const glass = ["#304344", "#384b4c", "#435456"];
  const z0 = 3.075;
  const z1 = 8.897;
  const width = z1 - z0 - 0.32;
  const middle = (z0 + z1) / 2;
  // Measured West-side bay runs from x=59.236 to x=59.263 in the plaza
  // frame. The finish joins the original masonry across its slight rake.
  const wallX = (z) =>
    THREE.MathUtils.lerp(59.236, 59.263, (z - z0) / (z1 - z0));
  box(wallX(middle) - 0.028, 5.45, middle, 0.095, 3.36, width, bronze);
  const bay = width / 5;
  for (let i = 0; i < 5; i++) {
    const z = middle + (i - 2) * bay;
    const x = wallX(z) - 0.086;
    const active = i >= 1 && i <= 3;
    box(x, 5.09, z, 0.07, 2.58, bay - 0.09, glass[i % 3]);
    box(x, 6.68, z, 0.07, 0.48, bay - 0.09, glass[(i + 1) % 3]);
    box(x - 0.042, 5.38, z + bay / 2 - 0.023, 0.09, 3.11, 0.046, bronze);
    box(x - 0.036, 3.94, z, 0.055, 0.24, bay - 0.09, bronze);
    if (active) {
      box(x - 0.05, 5.12, z - bay * 0.17, 0.025, 2.59, 0.045, bronze);
      box(x - 0.091, 4.91, z - bay * 0.08, 0.085, 0.28, 0.033, "#b7ad9d");
    }
  }
  for (const z of [z0 + 0.09, z1 - 0.1]) {
    box(wallX(z) - 0.1, 5.5, z, 0.24, 3.47, 0.18, brick);
  }
  box(wallX(middle) - 0.082, 7.3, middle, 0.22, 0.55, width + 0.13, brick);
  box(wallX(middle) - 0.16, 7.66, middle, 0.37, 0.15, width + 0.25, trim);
  const fascia = wallX(middle) - 0.195;
  letter(
    [
      [fascia, z0 + 0.22],
      [fascia, z1 - 0.22],
    ],
    7.04,
    7.57,
    [
      { text: "WARREN WEAVER HALL", font: "600 56px sans-serif" },
      { text: "251 MERCER STREET", font: "500 45px sans-serif" },
    ],
    "#f4eee4",
  );

  // Connect the existing doorway datum to the sampled raised paving about
  // half a metre in front of its existing wall.
  const a = z0 + 0.18;
  const b = z1 - 0.18;
  const x = 58.57;
  const bottom = 3.52;
  const insideY = 3.766;
  const outsideY = 3.777;
  face(
    [x, outsideY, a],
    [x, outsideY, b],
    [wallX(b), insideY, b],
    [wallX(a), insideY, a],
    "#9f9589",
    true,
  );
  face(
    [x, bottom, a],
    [x, outsideY, a],
    [wallX(a), insideY, a],
    [wallX(a), bottom, a],
    "#75695f",
  );
  face(
    [x, bottom, b],
    [wallX(b), bottom, b],
    [wallX(b), insideY, b],
    [x, outsideY, b],
    "#75695f",
  );
  face(
    [x, bottom, a],
    [x, bottom, b],
    [x, outsideY, b],
    [x, outsideY, a],
    "#75695f",
  );

  // Follow the measured ground-floor pane centers. A wider trim ring
  // frames the original windows and sills without adding a second pane.
  const centers = [
    15.337, 18.437, 21.537, 24.637, 27.737, 30.837, 33.937, 37.037, 46.464,
    49.354,
  ];
  for (const z of centers) {
    const x = 59.535 + (z - 15.337) * 0.0046 - 0.03;
    for (const side of [-1, 1])
      box(x, 6.0, z + side * 0.81, 0.11, 1.98, 0.087, brick);
    box(x, 6.986, z, 0.11, 0.11, 1.71, brick);
    box(x - 0.031, 5.045, z, 0.17, 0.1, 1.72, trim);
  }
  dressCourantTower(make);
  make.finish();
}
