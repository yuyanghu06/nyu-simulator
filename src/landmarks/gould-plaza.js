import * as THREE from "three";
import { boxObstacle } from "../prop-obstacle.js";
import { createGouldFrontage } from "./gould-plaza-frontage.js";
import { createGouldFurnishings } from "./gould-plaza-furnishings.js";
import { createTischPlazaFront } from "./tisch-plaza-front.js";

const southApron = new THREE.Color("#d3d1cc");
const circle = new THREE.Color("#bcbdbb");
const courtyard = new THREE.Color("#b4a99a");
const pergolaPaving = new THREE.Color("#90908d");

function stoneTone(x, z, col, row, tone) {
  const inApron =
    THREE.MathUtils.smoothstep(x, 12.5, 15.2) *
    (1 - THREE.MathUtils.smoothstep(x, 45.1, 48.0)) *
    THREE.MathUtils.smoothstep(z, 12.9, 15.45);
  const underPergola =
    THREE.MathUtils.smoothstep(x, 6.7, 7.25) *
    (1 - THREE.MathUtils.smoothstep(x, 56.5, 57.2)) *
    (1 - THREE.MathUtils.smoothstep(z, 8.1, 9.1));
  const ringRadius = Math.hypot(x - 33.2, z - 26.1);
  const outsideBand = Math.abs(ringRadius - 11.5);
  const insideBand = Math.abs(ringRadius - 6.2);
  const ringColor =
    0.57 * (1 - THREE.MathUtils.smoothstep(outsideBand, 0.17, 0.61)) +
    0.36 * (1 - THREE.MathUtils.smoothstep(insideBand, 0.09, 0.43));
  const seed = Math.imul(col, 92837111) ^ Math.imul(row, 689287499);
  const variation =
    ((Math.imul(seed ^ (seed >>> 13), 15485863) >>> 0) / 2 ** 32) * 0.12;

  return tone
    .copy(courtyard)
    .lerp(southApron, inApron)
    .lerp(circle, inApron * ringColor)
    .lerp(pergolaPaving, underPergola)
    .multiplyScalar(0.94 + variation);
}

function graniteTexture() {
  const size = 128;
  const specks = new Uint8Array(size * size * 4);
  let state = 0x9d1b98cf;
  for (let i = 0; i < specks.length; i += 4) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const sample = state >>> 24;
    const tone = sample < 37 ? 196 + sample : 230 + sample * 0.09;
    specks.set([tone, tone, tone, 255], i);
  }
  const texture = new THREE.DataTexture(specks, size, size);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

function createPavers({ inside, elevation, frame }) {
  const positions = [];
  const colors = [];
  const uv = [];
  const tone = new THREE.Color();
  const pitchX = 0.92;
  const pitchZ = 0.455;
  const joint = 0.014;
  const width = pitchX - joint;
  const depth = pitchZ - joint;
  let pavers = 0;

  for (let row = 0; row * pitchZ < 62.3; row++) {
    const z = joint + row * pitchZ;
    for (let col = 0; col * pitchX < 58.7; col++) {
      const x = 0.31 + (col - (row % 3) / 3) * pitchX;
      const corners = [
        [x, z],
        [x, z + depth],
        [x + width, z + depth],
        [x + width, z],
      ];
      if (!corners.every(([a, b]) => inside(a, b))) continue;
      stoneTone(x + width / 2, z + depth / 2, col, row, tone);
      for (const i of [0, 1, 2, 0, 2, 3]) {
        const [a, b] = corners[i];
        positions.push(a, elevation(a) + 0.009, b);
        colors.push(tone.r, tone.g, tone.b);
        uv.push(a * 1.08, b * 1.08);
      }
      pavers++;
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geometry.computeVertexNormals();
  geometry.applyMatrix4(frame);
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: graniteTexture(),
      roughness: 0.94,
    }),
  );
  mesh.name = "Gould Plaza paving";
  return { mesh, pavers };
}

// Original reconstruction of the renovation from four courtyard photographs.
export function createGouldPlaza() {
  const origin = new THREE.Vector3(98.137, 0, 174.033);
  const east = new THREE.Vector3(0.84055, 0, 0.54173).normalize();
  const south = new THREE.Vector3(-east.z, 0, east.x);
  const frame = new THREE.Matrix4().makeBasis(
    east,
    new THREE.Vector3(0, 1, 0),
    south,
  );
  frame.setPosition(origin);
  // The old slab occupied only 22 x 22m. Building footprints define this court:
  // Stern/KMC west (including rotunda), Tisch south, Warren Weaver/Courant east.
  const westCurve = [
    [0, 13.67],
    [0.75, 13.69],
    [1.5, 13.77],
    [2.24, 13.91],
    [2.96, 14.11],
    [3.66, 14.37],
    [4.34, 14.69],
    [4.99, 15.07],
    [5.61, 15.5],
    [6.19, 15.98],
    [6.73, 16.5],
    [7.22, 17.07],
    [7.66, 17.68],
    [8.05, 18.32],
    [8.38, 19],
    [8.66, 19.7],
    [8.87, 20.41],
    [9.03, 21.15],
    [9.13, 21.89],
    [9.16, 22.65],
    [9.12, 23.4],
    [9.03, 24.14],
    [8.87, 24.88],
    [8.66, 25.6],
    [8.38, 26.29],
    [8.05, 26.97],
    [7.66, 27.61],
    [7.22, 28.22],
    [6.73, 28.79],
    [6.19, 29.31],
    [5.61, 29.79],
    [4.99, 30.22],
    [4.34, 30.6],
    [3.66, 30.92],
    [2.96, 31.18],
    [2.24, 31.38],
    [1.5, 31.52],
    [0.75, 31.6],
    [0, 31.62],
  ];
  const outline = [
    [0.3, 0],
    [58.7, 0],
    [58.7, 62.3],
    [49.6, 62.3],
    [49.6, 36.8],
    [0.3, 36.8],
    [0.3, 32.0],
    ...westCurve
      .slice()
      .reverse()
      .map(([x, z]) => [x + 0.3, z]),
    [0.3, 13.2],
  ];
  const obstacles = [];
  const elevation = (x) => 2.93 + (x / 60) * (3.752 - 2.89);
  function inside(x, z) {
    let result = false;
    for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
      const [a, b] = outline[i],
        [c, d] = outline[j];
      if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a)
        result = !result;
    }
    return result;
  }
  function slabEdge([ax, az], [bx, bz]) {
    const span = Math.hypot(bx - ax, bz - az);
    const sections = Math.ceil(span / 3);
    for (let i = 0; i < sections; i++) {
      const middle = (i + 0.5) / sections;
      const x = THREE.MathUtils.lerp(ax, bx, middle);
      const z = THREE.MathUtils.lerp(az, bz, middle);
      const edgeFrame = new THREE.Matrix4()
        .makeRotationY(-Math.atan2(bz - az, bx - ax))
        .setPosition(x, 0, z);
      const length = span / sections;
      const lowX = THREE.MathUtils.lerp(
        ax,
        bx,
        (i + Number(bx < ax)) / sections,
      );
      const bounds = new THREE.Box3(
        new THREE.Vector3(-length / 2, -0.12, -0.035),
        new THREE.Vector3(length / 2, elevation(lowX) - 0.02, 0.035),
      );
      obstacles.push(
        boxObstacle(bounds, frame.clone().multiply(edgeFrame), {
          source: "Gould Plaza: slab edges",
        }),
      );
    }
  }

  // Solid slab edges leave the staircase and west ramp landings open.
  slabEdge(outline[0], [7.8, 0]);
  slabEdge([10.5, 0], [49.35, 0]);
  slabEdge([57.1, 0], outline[1]);
  for (let i = 1; i < outline.length; i++)
    slabEdge(outline[i], outline[(i + 1) % outline.length]);

  const shape = new THREE.Shape(
    outline.map(([x, z]) => new THREE.Vector2(x, -z)),
  );
  const slab = new THREE.ExtrudeGeometry(shape, {
    depth: 1,
    steps: 1,
    bevelEnabled: false,
  });
  slab.rotateX(-Math.PI / 2);
  // Keep the foundation grounded while meeting the measured building datums.
  const pos = slab.attributes.position;
  for (let i = 0; i < pos.count; i++)
    pos.setY(i, pos.getY(i) < 0.5 ? -0.12 : elevation(pos.getX(i)));
  slab.computeVertexNormals();
  slab.applyMatrix4(frame);
  const base = new THREE.Mesh(
    slab,
    new THREE.MeshStandardMaterial({ color: "#9d9890", roughness: 0.98 }),
  );
  base.name = "Gould Plaza paving";

  const paving = createPavers({ inside, elevation, frame });
  const frontage = createGouldFrontage({ frame, elevation });
  const furnishings = createGouldFurnishings({ frame, elevation });
  const tisch = createTischPlazaFront({ frame, elevation });
  const group = new THREE.Group();
  group.name = "Gould Plaza";
  group.add(base, paving.mesh, frontage.root, furnishings.root, tisch.root);
  group.userData = {
    groundMeshes: [
      base,
      paving.mesh,
      ...frontage.groundMeshes,
      ...tisch.groundMeshes,
    ],
    obstacles: [
      ...obstacles,
      ...frontage.obstacles,
      ...furnishings.obstacles,
      ...tisch.obstacles,
    ],
    coordinateSpace: "Washington Square map meters; identity transform",
    modelFidelity: "Photo-informed reconstruction of the renovated plaza",
    architecture: {
      pavers: paving.pavers,
      ...frontage.architecture,
      ...furnishings.architecture,
      mainCourtMeters: [58.7, 36.8],
      reference: "docs/gould-plaza-reference.md",
    },
    planting: furnishings.planting,
  };
  return group;
}
