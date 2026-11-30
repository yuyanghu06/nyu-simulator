import * as THREE from "three";
import { getSurfaceTexture, sidewalkTextureRepeat } from "./surface-detail.js";

// Coordinates measured from the saved Washington Square South paving.
// Stations run along the street, with positive cross-street offsets into the park.
const originX = 6.2592;
const originZ = 103.0155;
const alongX = Math.cos(0.575);
const alongZ = Math.sin(0.575);
const sidewalkHeight = 0.158;

// Each station records distance along the street, the low sidewalk edge, the
// raised edge, and its height. The two runs stop at the existing ramp shoulders.
const westRun = [
  [-20.17, 4.85, 4.982, 0.75],
  [-3.063, 4.977, 4.978, 0.75],
  [-1.246, 4.99, 4.99, 0.75],
];
const eastRun = [
  [1.254, 5.009, 5.009, 0.75],
  [27.505, 5.207, 5.207, 0.725],
  [54.952, 5.413, 5.413, 0.725],
  [61.04, 5.459, 5.459, 0.725],
];

// The bottom of each return follows the original ramp, up to where the wider
// park path resumes. Leave the crosswalk paint and the ramp surface exposed.
const rampSides = [
  [
    [-1.246, 4.99, sidewalkHeight, 0.75],
    [-1.246, 5.098, 0.178, 0.75],
    [-1.048, 5.098, 0.178, 0.75],
    [-1.055, 6.841, 0.515, 0.725],
  ],
  [
    [1.254, 5.009, sidewalkHeight, 0.75],
    [1.254, 5.095, 0.178, 0.75],
    [1.057, 5.1, 0.179, 0.75],
    [1.051, 6.84, 0.515, 0.725],
  ],
];

function streetPoint(along, across, y) {
  return [
    originX + along * alongX + across * alongZ,
    y,
    originZ + along * alongZ - across * alongX,
  ];
}

function addQuad(positions, a, b, c, d) {
  positions.push(...a, ...b, ...c, ...a, ...c, ...d);
}

function addRetainingFace(positions, uv, start, end, distance) {
  const [a, av, bottomA, topA] = start;
  const [b, bv, bottomB, topB] = end;
  const nextDistance = distance + Math.hypot(b - a, bv - av);
  addQuad(
    positions,
    streetPoint(a, av, bottomA),
    streetPoint(b, bv, bottomB),
    streetPoint(b, bv, topB),
    streetPoint(a, av, topA),
  );
  // Continue the concrete pattern around corners using face distance and height.
  const startU = distance / sidewalkTextureRepeat;
  const endU = nextDistance / sidewalkTextureRepeat;
  addQuad(
    uv,
    [startU, bottomA / sidewalkTextureRepeat],
    [endU, bottomB / sidewalkTextureRepeat],
    [endU, topB / sidewalkTextureRepeat],
    [startU, topA / sidewalkTextureRepeat],
  );
  return nextDistance;
}

function makeMesh(positions, material, name) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  return mesh;
}

export function createSouthSidewalk(groundMeshes) {
  const curb = groundMeshes.find((mesh) => mesh.name === "Park_edge");
  const sidewalk = groundMeshes.find(
    (mesh) => mesh.name === "Mapped_walk_surface",
  );
  const facePositions = [];
  const faceUVs = [];
  const pavingPositions = [];
  for (const run of [westRun, eastRun]) {
    let distance = run[0][0];
    for (let i = 1; i < run.length; i++) {
      const [a, walkA, lipA, topA] = run[i - 1];
      const [b, walkB, lipB, topB] = run[i];
      distance = addRetainingFace(
        facePositions,
        faceUVs,
        [a, lipA, sidewalkHeight, topA],
        [b, lipB, sidewalkHeight, topB],
        distance,
      );
      // Only infill the western break in the lower walking surface.
      if (Math.max(lipA - walkA, lipB - walkB) < 0.01) continue;
      addQuad(
        pavingPositions,
        streetPoint(a, walkA - 0.015, sidewalkHeight),
        streetPoint(b, walkB - 0.015, sidewalkHeight),
        streetPoint(b, lipB + 0.005, sidewalkHeight),
        streetPoint(a, lipA + 0.005, sidewalkHeight),
      );
    }
  }
  for (const side of rampSides) {
    let distance = side[0][0];
    for (let i = 1; i < side.length; i++)
      distance = addRetainingFace(
        facePositions,
        faceUVs,
        side[i - 1],
        side[i],
        distance,
      );
  }
  const root = new THREE.Group();
  const faceMaterial = curb.material.clone();
  faceMaterial.side = THREE.DoubleSide;
  faceMaterial.map = getSurfaceTexture("concrete");
  const face = makeMesh(
    facePositions,
    faceMaterial,
    "Washington Square South retaining face",
  );
  face.geometry.setAttribute(
    "uv",
    new THREE.Float32BufferAttribute(faceUVs, 2),
  );
  const paving = makeMesh(pavingPositions, sidewalk.material, sidewalk.name);
  root.add(face, paving);
  return { root, groundMeshes: [paving] };
}
