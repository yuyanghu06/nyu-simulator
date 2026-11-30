import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { boxObstacle, circleObstacle } from "../prop-obstacle.js";

const colors = {
  shell: ["#f7f6ef", "#fff3dc", 1.45],
  metal: ["#272725"],
  timber: ["#34322e"],
  rust: ["#83483c"],
  edging: ["#2e302c"],
  soil: ["#535043"],
  foliage: ["#5b703f"],
  leafTips: ["#829658"],
  bark: ["#695743"],
  light: ["#e4dfcf", "#ffedc7", 1.7],
};

function outline(points, rounding) {
  const shape = new THREE.Shape();
  function toward(a, b) {
    return a.clone().lerp(b, rounding);
  }
  for (const [i, corner] of points.entries()) {
    const start = toward(
      corner,
      points[(i + points.length - 1) % points.length],
    );
    const end = toward(corner, points[(i + 1) % points.length]);
    if (!i) shape.moveTo(start.x, start.y);
    else shape.lineTo(start.x, start.y);
    shape.quadraticCurveTo(corner.x, corner.y, end.x, end.y);
  }
  shape.closePath();
  return shape;
}

function capsule(width, depth) {
  const w = width * 0.5;
  const d = depth * 0.5;
  const r = Math.min(d, w) * 0.9;
  return outline(
    [
      [-w, -d],
      [w, -d],
      [w, d],
      [-w, d],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
    r / Math.max(w, d),
  );
}

function cast(shape, height, bevel) {
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: height - bevel * 2,
    bevelEnabled: bevel > 0,
    bevelSize: bevel * 0.84,
    bevelThickness: bevel,
    bevelSegments: 3,
    curveSegments: 5,
    steps: 2,
  });
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, bevel, 0);
  return geometry;
}

function lens(width, depth) {
  return outline(
    [
      [-width * 0.53, -depth * 0.39],
      [width * 0.54, -depth * 0.35],
      [-width * 0.09, depth * 0.59],
    ].map(([x, z]) => new THREE.Vector2(x, z)),
    0.29,
  );
}

function makeShell(shape) {
  const geometry = cast(shape, 0.46, 0.11);
  const p = geometry.attributes.position;
  // Widen the upper body so the shell has the tapered profile in the photos.
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    const width = 0.73 + 0.27 * Math.sin((y / 0.46) * 1.74);
    p.setX(i, p.getX(i) * width);
    p.setZ(i, p.getZ(i) * width);
    geometry.attributes.uv.setXY(i, 0.5, y / 0.46);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function shellGlow() {
  const height = 32;
  const pixels = new Uint8Array(height * 4);
  for (let i = 0; i < height; i++) {
    const level = i / (height - 1);
    const glow = Math.round(255 * (0.4 + 0.6 * Math.sin(level * 1.72)));
    pixels.set([glow, glow, glow, 255], i * 4);
  }
  const texture = new THREE.DataTexture(pixels, 1, height);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export function createGouldFurnishings({ frame, elevation }) {
  const root = new THREE.Group();
  root.name = "Renovated Gould Plaza furnishings";
  const batches = new Map();
  const obstacles = [];
  const nightPools = [];
  const crowns = [];

  function placement(x, z, rotation = 0) {
    return frame
      .clone()
      .multiply(
        new THREE.Matrix4()
          .makeRotationY(rotation)
          .setPosition(x, elevation(x, z) + 0.027, z),
      );
  }
  function place(geometry, material, transform) {
    const plain = geometry.index ? geometry.toNonIndexed() : geometry;
    if (plain !== geometry) geometry.dispose();
    if (material !== "shell") plain.deleteAttribute("uv");
    // Apply the world transform after the prop is shaped in plaza meters.
    plain.applyMatrix4(transform);
    if (!batches.has(material)) batches.set(material, []);
    batches.get(material).push(plain);
  }
  function box(transform, key, x, y, z, w, h, d, slope = 0) {
    const geometry = new THREE.BoxGeometry(w, h, d);
    if (slope) geometry.rotateX(slope);
    geometry.translate(x, y, z);
    place(geometry, key, transform);
  }
  function branch(transform, key, a, b, radius, taper, sides = 6) {
    const p = new THREE.Vector3(...a);
    const q = new THREE.Vector3(...b);
    const delta = q.clone().sub(p);
    const geometry = new THREE.CylinderGeometry(
      taper,
      radius,
      delta.length(),
      sides,
    );
    geometry.applyQuaternion(
      new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        delta.normalize(),
      ),
    );
    geometry.translate(...p.lerp(q, 0.5).toArray());
    place(geometry, key, transform);
  }
  function collision(transform, w, d, top, name) {
    obstacles.push(
      boxObstacle(
        new THREE.Box3(
          new THREE.Vector3(-w / 2, 0, -d / 2),
          new THREE.Vector3(w / 2, top, d / 2),
        ),
        transform,
        { source: `Gould Plaza: ${name}` },
      ),
    );
  }
  function glow(transform, radius) {
    const { x, z } = new THREE.Vector3().setFromMatrixPosition(transform);
    nightPools.push({ x, z, radius });
  }

  // The photos show loose rows and irregular rotations on the pale Tisch apron.
  const seats = [
    [23.7, 19.5, 2.55, 1.44, 0.55],
    [18.4, 23.8, 2.08, 1.27, -0.31],
    [31.5, 22.1, 2.29, 1.35, 0.93],
    [37.9, 23.1, 2.1, 1.27, -0.84],
    [24.2, 26.0, 1.94, 1.25, 1.92],
    [34.8, 27.0, 2.45, 1.44, 0.04],
    [19.7, 29.2, 1.81, 1.14, 0.64],
    [27.9, 30.5, 1.9, 1.24, -0.4],
    [39.3, 30.8, 2.17, 1.3, 2.25],
  ];
  for (const [x, z, w, d, angle] of seats) {
    const base = placement(x, z, angle);
    const shape = lens(w, d);
    place(makeShell(shape), "shell", base);
    const floor = new THREE.Vector3().setFromMatrixPosition(base).y;
    obstacles.push({
      polygon: shape
        .getPoints(5)
        .slice(0, -1)
        .map((point) => {
          const world = new THREE.Vector3(point.x, 0, -point.y).applyMatrix4(
            base,
          );
          return [world.x, world.z];
        }),
      bottom: floor,
      top: floor + 0.46,
      source: "Gould Plaza: illuminated seats",
    });
    glow(base, 1.8);
  }

  const beds = [
    [48, 17.0, 8.2, 3.1, -0.07],
    [50, 29.5, 8.5, 2.7, 0.08],
    [13.9, 31.6, 6.9, 1.62, -0.08],
    [42, 33.3, 5.3, 1.47, -0.05],
  ];
  for (const [index, [x, z, w, d, angle]] of beds.entries()) {
    const base = placement(x, z, angle);
    place(cast(capsule(w, d), 0.24, 0.035), "edging", base);
    const soil = cast(capsule(w - 0.22, d - 0.22), 0.225, 0);
    soil.translate(0, 0.035, 0);
    place(soil, "soil", base);
    collision(base, w * 0.91, d * 0.89, 0.26, "planting beds");
    for (let i = 0; i < Math.round(w * 6); i++) {
      const u = Math.sin((i + 2) * 5.93);
      const v = Math.cos((i + 3) * 4.55);
      const geometry = new THREE.IcosahedronGeometry(0.24 + (i % 5) * 0.038);
      geometry.scale(1.25, 0.62, 1);
      geometry.translate(u * w * 0.4, 0.31 + (i % 3) * 0.052, v * d * 0.34);
      place(geometry, i % 4 ? "foliage" : "leafTips", base);
    }
    const treeX = index % 2 ? 0.66 : -1.03;
    const treeHeight = 3.7 + (index % 3) * 0.27;
    branch(
      base,
      "bark",
      [treeX, 0.19, 0],
      [treeX + 0.12, treeHeight, 0.12],
      0.092,
      0.035,
      7,
    );
    const trunk = new THREE.Vector3(treeX, 0.2, 0).applyMatrix4(base);
    obstacles.push(
      circleObstacle(trunk.x, trunk.z, 0.1, trunk.y, trunk.y + treeHeight, {
        source: "Gould Plaza: tree trunks",
      }),
    );
    for (let branchIndex = 0; branchIndex < 7; branchIndex++) {
      const direction = branchIndex * 2.3999;
      const dx = Math.cos(direction);
      const dz = Math.sin(direction);
      const height = 1.5 + (branchIndex % 4) * 0.41;
      const tip = [
        treeX + dx * 1.3,
        height + 1.03 + (branchIndex % 3) * 0.25,
        dz * 1.05,
      ];
      branch(base, "bark", [treeX, height, 0], tip, 0.039, 0.012);
      const stem = [treeX + dx * 0.76, height + 0.64, dz * 0.62];
      branch(
        base,
        "bark",
        stem,
        [tip[0] - dz * 0.3, tip[1] + 0.4, tip[2] + dx * 0.45],
        0.019,
        0.007,
      );
      for (let i = 0; i < 3; i++) {
        const leaves = new THREE.IcosahedronGeometry(0.16 + i * 0.045, 0);
        leaves
          .scale(1.7, 0.72, 1.2)
          .translate(
            tip[0] + (i - 1) * 0.25,
            tip[1] + i * 0.12,
            tip[2] - i * 0.17,
          );
        place(leaves, (i + branchIndex) % 2 ? "foliage" : "leafTips", base);
      }
    }
    crowns.push({
      center: new THREE.Vector3(treeX + 0.14, treeHeight, 0.18)
        .applyMatrix4(base)
        .toArray(),
      size: [1.45, 1.2, 1.35],
    });
  }

  function chair(x, z, angle, material) {
    const base = placement(x, z, angle);
    for (const side of [-1, 1]) {
      const a = side * 0.32;
      branch(base, "metal", [a, 0.02, -0.37], [a, 0.31, 0.17], 0.044, 0.046);
      branch(base, "metal", [a, 0.02, 0.32], [a, 0.45, 0.27], 0.041, 0.044);
      box(base, material, a, 0.53, 0.04, 0.15, 0.055, 0.57);
    }
    for (let i = 0; i < 5; i++)
      box(
        base,
        material,
        0,
        0.31 + i * 0.012,
        -0.15 + i * 0.093,
        0.54,
        0.061,
        0.077,
      );
    for (let i = 0; i < 5; i++)
      box(
        base,
        material,
        -0.218 + i * 0.109,
        0.64,
        -0.28,
        0.095,
        0.67,
        0.053,
        -0.43,
      );
    collision(base, 0.7, 0.78, 0.92, "lounge chairs");
  }
  function table(x, z, angle) {
    const base = placement(x, z, angle);
    for (const x of [-0.31, 0.31])
      for (const z of [-0.27, 0.27])
        box(base, "metal", x, 0.2, z, 0.055, 0.4, 0.055);
    for (let i = 0; i < 4; i++)
      box(base, "timber", 0, 0.41, -0.24 + i * 0.16, 0.82, 0.055, 0.14);
    collision(base, 0.83, 0.68, 0.44, "tables");
  }
  for (const [x, z, angle] of [
    [12.7, 13.5, 0.24],
    [17.6, 12.1, -0.19],
    [21.1, 8.0, 0.16],
    [13.3, 28.1, 1.45],
    [45, 22.6, -0.6],
  ]) {
    const dx = Math.cos(angle);
    const dz = -Math.sin(angle);
    table(x, z, angle);
    chair(x - dx * 1.12, z - dz * 1.12, angle + Math.PI / 2, "timber");
    chair(
      x + dx * 1.16,
      z + dz * 1.16,
      angle - Math.PI / 2,
      z > 25 ? "rust" : "timber",
    );
  }

  for (const [x, z] of [
    [12.3, 16.7],
    [45.4, 14.7],
    [14.6, 32.1],
    [32.8, 32.0],
    [53.5, 23.0],
  ]) {
    const base = placement(x, z);
    branch(base, "metal", [0, 0, 0], [0, 0.095, 0], 0.17, 0.16, 10);
    branch(base, "metal", [0, 0.07, 0], [0, 3.75, 0], 0.057, 0.047, 10);
    for (let i = 0; i < 5; i++) {
      box(base, "light", 0, 3.28 + 0.076 * i, 0.045, 0.043, 0.039, 0.012);
      box(base, "light", 0, 3.28 + 0.076 * i, -0.045, 0.043, 0.039, 0.012);
    }
    const pos = new THREE.Vector3().setFromMatrixPosition(base);
    obstacles.push(
      circleObstacle(pos.x, pos.z, 0.17, pos.y, pos.y + 3.75, {
        source: "Gould Plaza: light poles",
      }),
    );
    glow(base, 2.5);
  }

  for (const [key, geos] of batches) {
    const [color, emission, strength] = colors[key];
    const material = new THREE.MeshStandardMaterial({
      color,
      roughness: key === "shell" ? 0.55 : 0.86,
      emissive: emission ?? "#000000",
      emissiveIntensity: 0,
    });
    if (strength) material.userData.nightEmission = strength;
    if (key === "shell") material.emissiveMap = shellGlow();
    const geom = mergeGeometries(geos, false);
    for (const geometry of geos) geometry.dispose();
    const mesh = new THREE.Mesh(geom, material);
    mesh.name =
      key === "shell"
        ? "Gould Plaza illuminated triangular seats"
        : `Gould Plaza furnishings ${key}`;
    root.add(mesh);
  }
  root.userData.nightPools = nightPools;
  return {
    root,
    obstacles,
    planting: { trees: beds.length, crowns, shrubPlanters: beds.length },
    architecture: { illuminatedSeats: seats.length, plantingBeds: beds.length },
  };
}
