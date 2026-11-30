import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { boxObstacle } from "../prop-obstacle.js";

const materialsByName = {
  steel: { color: "#a7aeb0", metalness: 0.55, roughness: 0.36 },
  black: { color: "#292928", metalness: 0.31, roughness: 0.51 },
  concrete: { color: "#99989a", roughness: 0.94 },
  steps: { color: "#c6c2b9", roughness: 0.89 },
  soil: { color: "#443931", roughness: 1 },
  leaf: { color: "#65734e", roughness: 1 },
  newLeaf: { color: "#819263", roughness: 1 },
};

function tileTexture(pixel, colorSpace = THREE.NoColorSpace) {
  const size = 128;
  const pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++)
      pixels.set(pixel(x / size, y / size), (y * size + x) * 4);
  const texture = new THREE.DataTexture(pixels, size, size);
  texture.colorSpace = colorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

function screenMaterial(opening = 0.32) {
  const pattern = tileTexture((u, v) => {
    const row = Math.round(v * 8);
    const offset = (row % 2) * 0.5;
    const x = u * 8 - offset;
    const dx = x - Math.round(x);
    const dy = v * 8 - row;
    const grain = Math.sin((dx + dy) * 5) * 0.028;
    const hole = Math.hypot(dx * 1.06, dy) < opening + grain;
    return [230, 224, 213, hole ? 0 : 255];
  });
  return new THREE.MeshStandardMaterial({
    color: "#232322",
    metalness: 0.44,
    roughness: 0.49,
    map: pattern,
    alphaTest: 0.52,
    side: THREE.DoubleSide,
  });
}

function woodMaterials() {
  const grain = tileTexture((u, v) => {
    const tau = Math.PI * 2;
    const bend = 1.25 * Math.sin(u * tau) + 0.48 * Math.sin(u * tau * 3);
    const wave = Math.sin(v * tau * 14 + bend);
    const finer = Math.sin(v * tau * 27 + bend * 1.8);
    const tone = 228 + wave * 10 + finer * 7 - Math.max(0, wave) ** 8 * 14;
    return [tone, tone, tone, 255];
  }, THREE.SRGBColorSpace);
  return ["#99643d", "#956039", "#86532f", "#a96e42"].map(
    (color) =>
      new THREE.MeshStandardMaterial({ color, map: grain, roughness: 0.77 }),
  );
}

function frontLettering() {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 96;
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.font = "700 68px sans-serif";
  context.fillStyle = "#fff8eb";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText("NEW YORK UNIVERSITY", 384, 48, 750);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({
    map: texture,
    color: "#ffffff",
    transparent: true,
    alphaTest: 0.24,
    roughness: 1,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
}

export function createGouldFrontage({ frame, elevation, canopyGrade }) {
  const root = new THREE.Group();
  root.name = "West Fourth Street pergola and entrance";
  const groundMeshes = [];
  const obstacles = [];
  const batches = new Map();
  const metals = Object.fromEntries(
    Object.entries(materialsByName).map(([name, spec]) => [
      name,
      new THREE.MeshStandardMaterial(spec),
    ]),
  );
  const wood = woodMaterials();
  const screen = screenMaterial();
  const roof = { grade: canopyGrade };

  function add(
    geometry,
    material,
    { grade = elevation, walkable, block } = {},
  ) {
    const baked = geometry.index ? geometry.toNonIndexed() : geometry;
    if (baked !== geometry) geometry.dispose();
    const positions = baked.attributes.position;
    if (grade)
      for (let i = 0; i < positions.count; i++)
        positions.setY(i, positions.getY(i) + grade(positions.getX(i)));
    if (block) {
      baked.computeBoundingBox();
      obstacles.push(
        boxObstacle(baked.boundingBox, frame, {
          source: `Gould Plaza: ${block}`,
        }),
      );
    }
    baked.computeVertexNormals();
    baked.applyMatrix4(frame);
    const name = walkable || material.uuid;
    if (!batches.has(name))
      batches.set(name, { material, walkable, pieces: [] });
    batches.get(name).pieces.push(baked);
  }

  function box(x, z, width, depth, bottom, top, material, options) {
    const piece = new THREE.BoxGeometry(width, top - bottom, depth);
    const pos = piece.attributes.position;
    const uv = piece.attributes.uv;
    if (wood.includes(material))
      for (let i = 0; i < pos.count; i++)
        uv.setXY(i, pos.getZ(i) * 0.48, pos.getX(i) + pos.getY(i));
    piece.translate(x + width * 0.5, (bottom + top) * 0.5, z + depth * 0.5);
    add(piece, material, options);
  }

  function rod(from, to, radius, block) {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const span = b.clone().sub(a);
    const piece = new THREE.CylinderGeometry(radius, radius, span.length(), 7);
    piece.applyQuaternion(
      new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        span.normalize(),
      ),
    );
    piece.translate(...a.lerp(b, 0.5));
    add(piece, metals.steel, { grade: null, block });
  }

  function concreteBlock(x0, x1, z0, z1, heightAt, material, options) {
    const piece = new THREE.BoxGeometry(x1 - x0, 1, z1 - z0);
    piece.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
    const pos = piece.attributes.position;
    for (let i = 0; i < pos.count; i++)
      pos.setY(i, pos.getY(i) > 0 ? heightAt(pos.getX(i), pos.getZ(i)) : -0.12);
    add(piece, material, { grade: null, ...options });
  }

  function screenPanel(a, b, z, bottom, top, density, material, block) {
    const corners = [
      [a, bottom(a), z],
      [a, top(a), z],
      [b, top(b), z],
      [b, bottom(b), z],
    ];
    const vertices = [0, 1, 2, 0, 2, 3].map((j) => corners[j]);
    const panel = new THREE.BufferGeometry();
    panel.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(vertices.flat(), 3),
    );
    panel.setAttribute(
      "uv",
      new THREE.Float32BufferAttribute(
        vertices.flatMap(([x, y]) => [x * density, y * density]),
        2,
      ),
    );
    add(panel, material, { grade: null, block });
  }

  const width = 0.345;
  let slats = 0;
  for (let x = 6.8; x < 57.0; x += 0.465) {
    const front = 0.14 + Math.sin(slats * 0.83) * 0.1;
    const back = 8.78 + Math.sin(slats * 0.7) * 0.11;
    const timber = wood[slats % wood.length];
    box(x, front, width, back - front, 3.43, 3.75, timber, roof);
    for (const end of [front - 0.025, back - 0.01])
      box(x - 0.009, end, width + 0.018, 0.035, 3.44, 3.77, metals.black, roof);
    slats++;
  }
  for (const z of [1.6, 7.55]) {
    box(6.73, z - 0.08, 50.46, 0.16, 3.28, 3.43, metals.black, roof);
    for (const x of [7.4, 13.8, 21.6, 31.8, 38.4, 48, 56.6]) {
      const floor = elevation(x, z);
      box(
        x - 0.085,
        z - 0.085,
        0.17,
        0.17,
        floor - 0.01,
        canopyGrade(x) + 3.31,
        metals.black,
        {
          block: "pergola supports",
          grade: null,
        },
      );
      box(
        x - 0.13,
        z - 0.13,
        0.26,
        0.26,
        floor - 0.015,
        floor + 0.048,
        metals.black,
        { grade: null },
      );
    }
  }

  const litSoffit = new THREE.MeshStandardMaterial({
    color: "#ddd1b1",
    emissive: "#ffe0a1",
    emissiveIntensity: 0,
  });
  litSoffit.userData.nightEmission = 1.4;
  for (const x of [9.5, 16.8, 24.2, 31.6, 39.4, 46.9, 54.2]) {
    box(x - 0.06, 6.14, 0.12, 0.36, 3.34, 3.45, metals.black, roof);
    box(x - 0.043, 6.17, 0.086, 0.3, 3.33, 3.345, litSoffit, roof);
  }

  const screenZ = 0.67;
  const screenBottom = (x) => elevation(x, screenZ) + 0.22;
  const screenTop = (x) => canopyGrade(x) + 3.045;
  let screens = 0;
  for (const [start, end] of [
    [6.8, 8.2],
    [13.6, 47.8],
    [52.6, 57],
  ]) {
    const panels = Math.ceil((end - start) / 1.58);
    const pitch = (end - start) / panels;
    for (let index = 0; index < panels; index++) {
      const x = start + index * pitch;
      screenPanel(
        x + 0.017,
        x + pitch - 0.017,
        screenZ,
        screenBottom,
        screenTop,
        2.3,
        screen,
        "perforated screens",
      );
      box(
        x,
        screenZ - 0.025,
        0.03,
        0.05,
        screenBottom(x),
        screenTop(x),
        metals.black,
        { grade: null },
      );
      screens++;
    }
    box(
      start,
      screenZ - 0.027,
      end - start,
      0.055,
      2.995,
      3.045,
      metals.black,
      roof,
    );
  }
  const lettering = frontLettering();
  if (lettering) {
    const x = 38.7;
    box(x - 2.16, screenZ - 0.063, 4.32, 0.045, 1.56, 2.14, metals.black);
    const sign = new THREE.PlaneGeometry(4.19, 0.56);
    sign.rotateY(Math.PI);
    sign.translate(x, 1.85, screenZ - 0.078);
    add(sign, lettering);
  }

  // The lower terrace meets the street through the east stair run.
  const stairX0 = 49.35;
  const stairX1 = 57.1;
  const stairFront = -5.76;
  const risers = 19;
  const stairTop = (x, i) =>
    THREE.MathUtils.lerp(0.17, elevation(x) + 0.008, (i + 1) / risers);
  for (let i = 0; i < risers; i++) {
    const z = stairFront + (i * -stairFront) / risers;
    concreteBlock(
      stairX0,
      stairX1,
      z,
      z - stairFront / risers + 0.001,
      (x) => stairTop(x, i),
      metals.steps,
      { walkable: "Gould Plaza street stairs" },
    );
  }
  for (const x of [stairX0 + 0.22, stairX1 - 0.21]) {
    for (const i of [1, 7, 13, risers - 1]) {
      const z = stairFront + ((i + 0.5) * -stairFront) / risers;
      const y = stairTop(x, i);
      rod([x, y, z], [x, y + 0.94, z], 0.035, "street stair rails");
    }
    rod(
      [x, stairTop(x, 1) + 0.94, stairFront + 0.42],
      [x, stairTop(x, risers - 1) + 0.94, -0.1],
      0.049,
      "street stair rails",
    );
  }

  // The long side ramp meets both the sidewalk and the open west screen bay.
  const rampTop = 10.5;
  const rampBottom = 46.3;
  const rampZ0 = -3.58;
  const rampZ1 = -1.25;
  const rampBase = 0.18;
  const topY = elevation(rampTop) + 0.016;
  const rampHeight = (x) =>
    THREE.MathUtils.lerp(
      topY,
      rampBase,
      THREE.MathUtils.clamp((x - rampTop) / (rampBottom - rampTop), 0, 1),
    );
  concreteBlock(
    rampTop,
    rampBottom,
    rampZ0,
    rampZ1,
    rampHeight,
    metals.concrete,
    { walkable: "Gould Plaza access ramp" },
  );
  concreteBlock(
    7.8,
    rampTop,
    rampZ0,
    0.06,
    (x) => elevation(x) + 0.023,
    metals.concrete,
    { walkable: "Gould Plaza access ramp" },
  );
  concreteBlock(
    rampBottom,
    48.25,
    -5.2,
    rampZ1,
    () => rampBase,
    metals.concrete,
    { walkable: "Gould Plaza access ramp" },
  );

  const posts = [
    8.12,
    rampTop,
    ...Array.from(
      { length: 15 },
      (_, i) => rampTop + ((i + 1) * (rampBottom - rampTop)) / 15,
    ),
  ];
  const deckAt = (x) => (x < rampTop ? elevation(x) + 0.023 : rampHeight(x));
  for (const z of [rampZ0 - 0.004, rampZ1 + 0.004]) {
    const row = z < rampZ0 ? posts : posts.slice(1);
    for (const x of row) {
      const y = deckAt(x);
      rod([x, y - 0.035, z], [x, y + 1.03, z], 0.032, "ramp cable rails");
    }
    for (let i = 1; i < row.length; i++) {
      const a = row[i - 1];
      const b = row[i];
      for (const h of [0.2, 0.34, 0.48, 0.62, 0.76, 0.9, 1.03])
        rod(
          [a, deckAt(a) + h, z],
          [b, deckAt(b) + h, z],
          h === 1.03 ? 0.048 : 0.011,
          "ramp cable rails",
        );
    }
  }
  const returnX = posts[0];
  const returnY = deckAt(returnX);
  const returnEnd = -0.3;
  rod(
    [returnX, returnY, returnEnd],
    [returnX, returnY + 1.03, returnEnd],
    0.032,
    "ramp return rail",
  );
  for (const h of [0.2, 0.34, 0.48, 0.62, 0.76, 0.9, 1.03])
    rod(
      [returnX, returnY + h, rampZ0],
      [returnX, returnY + h, returnEnd],
      h === 1.03 ? 0.048 : 0.011,
      "ramp return rail",
    );

  // The black mesh follows the ramp below the shallow planter. The actual
  // plaza slab is set back, leaving depth visible through the perforations.
  const mesh = screenMaterial(0.39);
  const meshZ = -1.165;
  const pitch = (47.7 - 12.4) / 23;
  const meshTop = (x) => elevation(x) + 0.46;
  function meshPost(x) {
    box(
      x - 0.028,
      meshZ - 0.032,
      0.056,
      0.064,
      deckAt(x),
      elevation(x) + 0.49,
      metals.black,
      { grade: null },
    );
  }
  for (let i = 0; i < 23; i++) {
    const x = 12.4 + i * pitch;
    screenPanel(
      x + 0.025,
      x + pitch - 0.025,
      meshZ,
      deckAt,
      meshTop,
      1.35,
      mesh,
      "street-facing black mesh",
    );
    meshPost(x);
  }
  meshPost(47.7);
  for (const [a, b] of [
    [12.37, 35],
    [35, 47.73],
  ]) {
    box(a, meshZ - 0.036, b - a, 0.113, 0.425, 0.525, metals.black);
    box(a, 0.128, b - a, 0.2, 0.44, 0.525, metals.black);
    box(a, -1.06, b - a, 1.2, 0.48, 0.493, metals.soil);
  }
  for (const x of [12.37, 47.61])
    box(x, meshZ, 0.12, 1.49, 0.44, 0.525, metals.black);
  for (let i = 0; i < 116; i++) {
    const x = 12.6 + i * 0.3;
    const h = 0.15 + (0.5 + Math.sin(i * 4.8) * 0.5) * 0.1;
    const shrub = new THREE.IcosahedronGeometry(1, 0);
    shrub.scale(0.27, h, 0.33 + (i % 4) * 0.048);
    shrub.rotateY(i * 1.8);
    shrub.translate(x, 0.48 + h * 0.43, -0.42 + Math.sin(i * 3.4) * 0.27);
    add(shrub, i % 4 === 0 ? metals.newLeaf : metals.leaf);
  }

  for (const { material, walkable, pieces } of batches.values()) {
    const geometry = mergeGeometries(pieces, false);
    for (const piece of pieces) piece.dispose();
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = walkable || "Gould Plaza frontage detail";
    root.add(mesh);
    if (walkable) groundMeshes.push(mesh);
  }
  return {
    root,
    groundMeshes,
    obstacles,
    architecture: { slats, screens, streetRisers: risers },
  };
}
