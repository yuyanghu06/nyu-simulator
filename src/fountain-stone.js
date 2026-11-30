import * as THREE from "three";

export const FOUNTAIN_WATER_HEIGHT = 1.27;
export const FOUNTAIN_OUTER_JETS = 8;
export const FOUNTAIN_NOZZLE_RADIUS = 8.63;

const fullCircle = Math.PI * 2;
const ringSegments = 160;

function stoneGrain() {
  const size = 128;
  const pixels = new Uint8Array(size * size * 4);
  let seed = 234651;
  for (let pixel = 0; pixel < size * size; pixel++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const grain = 218 + (seed >>> 27);
    pixels.set([grain, grain, grain, 255], pixel * 4);
  }
  const texture = new THREE.DataTexture(pixels, size, size);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(10, 1);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

function lathe(profile, segments = ringSegments, arc = fullCircle) {
  return new THREE.LatheGeometry(
    profile.map(([radius, height]) => new THREE.Vector2(radius, height)),
    segments,
    0,
    arc,
  );
}

function addRing(root, name, profile, material) {
  const mesh = new THREE.Mesh(lathe(profile), material);
  mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  root.add(mesh);
  return mesh;
}

function addJoints(root, material, profile, joints, offset, width) {
  const mesh = new THREE.InstancedMesh(
    lathe(profile, 1, width),
    material,
    joints,
  );
  mesh.name = "Radial stone joints";
  const transform = new THREE.Matrix4();
  for (let index = 0; index < joints; index++) {
    mesh.setMatrixAt(
      index,
      transform.makeRotationY(offset + (index * fullCircle) / joints),
    );
  }
  root.add(mesh);
}

export function createFountainStone([x, , z]) {
  const root = new THREE.Group();
  root.name = "Washington Square fountain stonework";
  root.position.set(x, FOUNTAIN_WATER_HEIGHT, z);
  const grain = stoneGrain();
  const stone = (color) =>
    new THREE.MeshStandardMaterial({ color, map: grain, roughness: 0.88 });
  const apronStone = stone("#999791");
  const lowerStone = stone("#727476");
  const wallStone = stone("#66696b");
  const copingStone = stone("#838688");
  const darkStone = stone("#555b60");
  const jointMaterial = new THREE.MeshStandardMaterial({
    color: "#555656",
    roughness: 0.96,
  });

  // The outer edge sinks slightly into the mapped paving. This annulus spans
  // the opening left by the original fountain and is the walkable approach.
  const apron = addRing(
    root,
    "Fountain stone apron",
    [
      [12.52, -0.563],
      [12.41, -0.52],
      [10.68, -0.522],
    ],
    apronStone,
  );
  apron.castShadow = false;
  addJoints(
    root,
    jointMaterial,
    [
      [12.41, -0.517],
      [10.68, -0.519],
    ],
    48,
    0.018,
    0.001,
  );

  addRing(
    root,
    "Lower fountain step",
    [
      [10.93, -0.65],
      [10.93, -0.429],
      [10.91, -0.394],
      [10.88, -0.378],
      [10.47, -0.378],
    ],
    lowerStone,
  );
  addJoints(
    root,
    jointMaterial,
    [
      [10.934, -0.521],
      [10.934, -0.429],
      [10.913, -0.391],
      [10.881, -0.375],
      [10.47, -0.375],
    ],
    48,
    0.061,
    0.001,
  );

  addRing(
    root,
    "Main fountain retaining course",
    [
      [10.5, -0.384],
      [10.5, -0.333],
      [10.46, -0.31],
      [10.46, -0.147],
      [10.43, -0.125],
      [10.08, -0.125],
    ],
    wallStone,
  );
  addJoints(
    root,
    jointMaterial,
    [
      [10.503, -0.375],
      [10.503, -0.333],
      [10.464, -0.309],
      [10.464, -0.145],
      [10.431, -0.122],
      [10.08, -0.122],
    ],
    48,
    0.009,
    0.0011,
  );

  addRing(
    root,
    "Recessed band beneath coping",
    [
      [10.11, -0.128],
      [10.11, -0.08],
      [10.09, -0.06],
      [10.09, 0.032],
      [10.04, 0.045],
    ],
    darkStone,
  );
  addRing(
    root,
    "Rounded fountain coping and wet inner wall",
    [
      [10.1, -0.061],
      [10.181, -0.055],
      [10.23, -0.018],
      [10.254, 0.041],
      [10.248, 0.111],
      [10.214, 0.175],
      [10.16, 0.216],
      [10.092, 0.23],
      [9.236, 0.23],
      [9.158, 0.215],
      [9.097, 0.177],
      [9.054, 0.118],
      [9.038, 0.05],
      [9.04, -0.035],
      [9.075, -0.35],
    ],
    copingStone,
  );
  addJoints(
    root,
    jointMaterial,
    [
      [10.186, -0.055],
      [10.234, -0.018],
      [10.258, 0.041],
      [10.252, 0.112],
      [10.217, 0.178],
      [10.162, 0.219],
      [10.092, 0.234],
      [9.236, 0.234],
      [9.156, 0.219],
      [9.094, 0.18],
      [9.05, 0.12],
      [9.034, 0.05],
    ],
    40,
    0.012,
    0.0015,
  );

  addRing(
    root,
    "Low central fountain nozzle platform",
    [
      [1.15, -0.08],
      [1.15, 0.073],
      [1.125, 0.126],
      [1.082, 0.158],
      [0.036, 0.158],
    ],
    darkStone,
  );
  const fittings = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.052, 0.067, 0.09, 10),
    new THREE.MeshStandardMaterial({
      color: "#575a4e",
      roughness: 0.58,
      metalness: 0.26,
    }),
    FOUNTAIN_OUTER_JETS + 1,
  );
  fittings.name = "Fountain jet fittings";
  const transform = new THREE.Object3D();
  for (let jet = 0; jet < FOUNTAIN_OUTER_JETS; jet++) {
    const angle = (jet * fullCircle) / FOUNTAIN_OUTER_JETS;
    transform.position.set(
      Math.cos(angle) * FOUNTAIN_NOZZLE_RADIUS,
      0.031,
      Math.sin(angle) * FOUNTAIN_NOZZLE_RADIUS,
    );
    transform.rotation.set(0, -angle, 0.49, "YXZ");
    transform.updateMatrix();
    fittings.setMatrixAt(jet, transform.matrix);
  }
  fittings.setMatrixAt(
    FOUNTAIN_OUTER_JETS,
    new THREE.Matrix4().makeTranslation(0, 0.174, 0),
  );
  root.add(fittings);

  return { root, groundMeshes: [apron] };
}
