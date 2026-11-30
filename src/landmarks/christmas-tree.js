import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export const CHRISTMAS_TREE_DIMENSIONS = Object.freeze({
  height: 13.716,
  radius: 2.35,
});
const HEIGHT = CHRISTMAS_TREE_DIMENSIONS.height;
const RADIUS = CHRISTMAS_TREE_DIMENSIONS.radius;
const source =
  "https://www.washingtonsquarenyc.org/the-annual-holiday-tree-lighting";
const crownRadius = (y) => Math.max(0.08, (2.3 * (12.98 - y)) / 11.88);

function batch(root, name, material) {
  const parts = [];
  return {
    add(
      geometry,
      position = [0, 0, 0],
      rotation = [0, 0, 0],
      scale = [1, 1, 1],
    ) {
      const matrix = new THREE.Matrix4().compose(
        new THREE.Vector3(...position),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation)),
        new THREE.Vector3(...scale),
      );
      geometry.applyMatrix4(matrix);
      const g = geometry.index ? geometry.toNonIndexed() : geometry;
      if (g !== geometry) geometry.dispose();
      g.deleteAttribute("uv");
      parts.push(g);
    },
    finish() {
      const mesh = new THREE.Mesh(mergeGeometries(parts, false), material);
      parts.forEach((p) => p.dispose());
      mesh.name = name;
      root.add(mesh);
    },
  };
}

function foliageGeometry() {
  const positions = [],
    colors = [];
  const palette = ["#163c2b", "#205136", "#285c3c", "#1c472e", "#315e3d"].map(
    (c) => new THREE.Color(c),
  );
  function triangle(a, b, c, color) {
    positions.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) colors.push(color.r, color.g, color.b);
  }
  function spray(angle, y, radius, width, shade) {
    const dx = Math.cos(angle),
      dz = Math.sin(angle),
      tx = -dz,
      tz = dx;
    const point = (t, side, lift = 0) => [
      dx * radius * t + tx * side,
      y + 0.22 - 0.4 * t + lift,
      dz * radius * t + tz * side,
    ];
    // A raised spine, overlapping serrated leaf fans and drooping tips give
    // each bough volume and an irregular evergreen outline from every side.
    for (let k = 0; k < 10; k++) {
      const a = 0.1 + k * 0.09,
        b = a + 0.09;
      const wa = width * Math.sin(a * Math.PI) * (0.72 + (k % 2) * 0.28);
      const wb = width * Math.sin(b * Math.PI) * (0.72 + ((k + 1) % 2) * 0.28);
      for (const side of [-1, 1]) {
        triangle(
          point(a, 0, 0.075),
          point(a, side * wa),
          point(b, side * wb),
          palette[(shade + (k % 2)) % palette.length],
        );
        triangle(
          point(a, 0, 0.075),
          point(b, side * wb),
          point(b, 0, 0.065),
          palette[shade % palette.length],
        );
        triangle(
          point(a, side * wa),
          point(a, 0, -0.04),
          point(b, side * wb),
          palette[0],
        );
      }
    }
  }
  for (let tier = 0; tier < 20; tier++) {
    const y = 1.27 + tier * 0.59,
      radius = crownRadius(y),
      count = 12;
    for (let j = 0; j < count; j++) {
      const a = (j * Math.PI * 2) / count + tier * 0.67;
      const rr = radius * (0.95 + 0.045 * Math.sin(j * 7 + tier));
      spray(a, y, rr, Math.min(0.57, rr * 0.29), 1 + ((j + tier) % 4));
      // Smaller upward sprays fill the gaps without a smooth cone surface.
      spray(
        a + 0.15,
        y + 0.24,
        rr * 0.81,
        Math.min(0.45, rr * 0.25),
        1 + ((j + tier + 1) % 4),
      );
    }
  }
  // Small leader at the crown meets the star stem.
  for (let j = 0; j < 7; j++)
    spray((j * Math.PI * 2) / 7, 12.73, 0.16, 0.07, 2);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function starGeometry() {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const angle = Math.PI / 2 + (i * Math.PI) / 5,
      radius = i % 2 ? 0.19 : 0.43;
    const p = [Math.cos(angle) * radius, Math.sin(angle) * radius];
    if (i) shape.lineTo(...p);
    else shape.moveTo(...p);
  }
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.12,
    bevelEnabled: false,
  });
  geometry.translate(0, 0, -0.06);
  return geometry;
}

export function createChristmasTree(arch, sampleGround) {
  const root = new THREE.Group();
  root.name = "christmas-tree";
  root.position.copy(arch.position);
  root.rotation.y = arch.rotation.y;
  // The saved streets have a hole at the monument footprint. Use the real
  // paving immediately outside its two entrances to seat the stand at that level.
  const ground = [
    [0, 0],
    [0, -4],
    [0, 4],
  ]
    .map(([x, z]) => {
      const p = new THREE.Vector3(x, 0, z)
        .applyAxisAngle(new THREE.Vector3(0, 1, 0), arch.rotation.y)
        .add(arch.position);
      return sampleGround(p.x, p.z);
    })
    .filter(Boolean);
  root.position.y = Math.max(...ground.map((p) => p.y));
  // This small solid support spans the known gap down to the scene's terrain
  // underlay at -0.13 m; its top touches the stand at the adjoining paving level.
  const supportBottom = -0.13;
  const supportHeight = root.position.y - supportBottom;
  const support = new THREE.Mesh(
    new THREE.CylinderGeometry(0.74, 0.79, supportHeight, 24),
    new THREE.MeshStandardMaterial({ color: "#aaa89c", roughness: 0.98 }),
  );
  support.name = "Stone support seated on terrain";
  support.position.y = -supportHeight / 2;
  root.add(support);
  const foliage = new THREE.Mesh(
    foliageGeometry(),
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.92,
      side: THREE.DoubleSide,
    }),
  );
  foliage.name = "Dense layered evergreen boughs";
  root.add(foliage);
  const wood = batch(
    root,
    "Trunk and branch wood",
    new THREE.MeshStandardMaterial({ color: "#604532", roughness: 1 }),
  );
  wood.add(new THREE.CylinderGeometry(0.09, 0.2, 12.95, 10), [0, 6.475, 0]);
  const metal = batch(
    root,
    "Tree stand and light strings",
    new THREE.MeshStandardMaterial({ color: "#26352a", roughness: 0.8 }),
  );
  for (const angle of [0, Math.PI / 2])
    metal.add(
      new THREE.BoxGeometry(0.14, 0.12, 1.14),
      [0, 0.06, 0],
      [0, angle, 0],
    );
  metal.add(new THREE.CylinderGeometry(0.24, 0.28, 0.28, 12), [0, 0.2, 0]);
  const gold = batch(
    root,
    "Gold ornaments and star",
    new THREE.MeshStandardMaterial({
      color: "#d9ad4a",
      metalness: 0.55,
      roughness: 0.31,
      emissive: "#9e6715",
      emissiveIntensity: 0.16,
    }),
  );
  const red = batch(
    root,
    "Red glass ornaments",
    new THREE.MeshStandardMaterial({
      color: "#b5252e",
      metalness: 0.25,
      roughness: 0.24,
    }),
  );
  const bulbs = batch(
    root,
    "Warm white holiday lights",
    new THREE.MeshStandardMaterial({
      color: "#fff1c4",
      emissive: "#ffdc91",
      emissiveIntensity: 4.2,
      roughness: 0.32,
    }),
  );
  const wirePoints = [];
  const bulbCount = 400,
    turns = 8;
  for (let i = 0; i <= bulbCount; i++) {
    const t = i / bulbCount,
      y = 1.22 + t * 11.53,
      angle = t * Math.PI * 2 * turns;
    const radius = crownRadius(y) + 0.025;
    const position = [Math.cos(angle) * radius, y, Math.sin(angle) * radius];
    wirePoints.push(new THREE.Vector3(...position));
    if (i < bulbCount)
      bulbs.add(new THREE.SphereGeometry(0.035, 7, 5), position);
  }
  metal.add(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(wirePoints),
      800,
      0.008,
      4,
      false,
    ),
  );
  let ornamentCount = 0;
  for (let row = 0; row < 12; row++) {
    const y = 1.65 + row * 0.87,
      radius = crownRadius(y) - 0.015;
    const count = row < 6 ? 8 : 6;
    for (let j = 0; j < count; j++) {
      const angle = (j * Math.PI * 2) / count + row * 0.87,
        orbY = y + 0.08 * Math.sin(j * 3 + row);
      const position = [
        Math.cos(angle) * radius,
        orbY,
        Math.sin(angle) * radius,
      ];
      const ornament = (row + j) % 3 ? red : gold;
      ornament.add(
        new THREE.SphereGeometry(row < 6 ? 0.072 : 0.061, 10, 6),
        position,
      );
      gold.add(new THREE.CylinderGeometry(0.018, 0.018, 0.033, 6), [
        position[0],
        orbY + 0.077,
        position[2],
      ]);
      ornamentCount++;
    }
  }
  gold.add(starGeometry(), [0, HEIGHT - 0.43, 0]);
  gold.add(new THREE.CylinderGeometry(0.018, 0.018, 0.4, 6), [0, 12.8, 0]);
  for (const parts of [wood, metal, gold, red, bulbs]) parts.finish();
  root.userData.christmasTree = {
    height: HEIGHT,
    radius: RADIUS,
    base: root.position.toArray(),
    support: { bottom: supportBottom, top: root.position.y, radius: 0.79 },
    bulbs: bulbCount,
    ornaments: ornamentCount,
    source,
    approximation:
      "Original evergreen and decorations, sized to the annual 45-foot tree; placement centered below the arch",
  };
  root.updateMatrixWorld(true);
  const obstacle = Array.from({ length: 32 }, (_, i) => {
    const a = (i * Math.PI) / 16;
    return [
      root.position.x + Math.cos(a) * RADIUS,
      root.position.z + Math.sin(a) * RADIUS,
    ];
  });
  return { root, obstacle };
}
