import * as THREE from "three";
import {
  createCanopyVolume,
  makeCanopyPen,
  sharedFoliageMaterial,
} from "./canopy-shapes.js";

// Keep the mapped trees and their trunk meshes. Build layered crowns and
// branches around the same crown centers and collision boxes.
function random(seed) {
  let n = seed;
  return () => {
    n = Math.imul(n ^ (n >>> 15), 1 | n);
    n ^= n + Math.imul(n ^ (n >>> 7), 61 | n);
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
  };
}

export function enhanceParkFoliage(treeRoot, { merged = false } = {}) {
  treeRoot.updateMatrixWorld(true);
  const crowns = [];
  const trunks = [];
  treeRoot.traverse((mesh) => {
    if (!mesh.isMesh || mesh.isInstancedMesh) return;
    if (merged) {
      if (mesh.name === "Park_vegetation_trunk") {
        trunks.push(...bakedBounds(mesh, 84));
        return;
      }
      if (!/^Park_vegetation_leaf/.test(mesh.name)) return;
      // Each source tree crown was baked as 240 non-indexed vertices. Recover
      // those original crowns from the merged GLB; its retained index buffer
      // identifies which trees are inside the loaded campus rectangle.
      for (const box of bakedBounds(mesh, 240)) {
        crowns.push({
          center: box.getCenter(new THREE.Vector3()),
          size: box.getSize(new THREE.Vector3()),
        });
      }
      mesh.visible = false;
      mesh.castShadow = false;
      return;
    }
    if (mesh.geometry.attributes.position.count === 46) {
      trunks.push(new THREE.Box3().setFromObject(mesh));
      return;
    }
    const material = Array.isArray(mesh.material)
      ? mesh.material[0]
      : mesh.material;
    const color = material?.color;
    if (!color || color.g <= color.r * 1.08 || color.g <= color.b * 1.15)
      return;
    const box = new THREE.Box3().setFromObject(mesh);
    const size = box.getSize(new THREE.Vector3());
    if (size.x < 2 || size.z < 2 || size.y < 2) return;
    crowns.push({ center: box.getCenter(new THREE.Vector3()), size });
    mesh.visible = false;
    mesh.castShadow = false;
  });
  const origin = new THREE.Vector3();
  for (const crown of crowns) {
    let closest = Math.max(crown.size.x, crown.size.z) * 0.47;
    for (const trunk of trunks) {
      trunk.getCenter(origin);
      const distance = Math.hypot(
        origin.x - crown.center.x,
        origin.z - crown.center.z,
      );
      if (distance >= closest) continue;
      closest = distance;
      crown.trunk = origin.clone();
      crown.trunk.y = trunk.max.y;
      crown.trunkFloor = trunk.min.y;
    }
  }
  return createBlockCanopies(crowns);
}

function bakedBounds(mesh, stride) {
  const positions = mesh.geometry.attributes.position;
  const indices = mesh.geometry.index;
  const active = new Set();
  if (indices)
    for (let i = 0; i < indices.count; i++)
      active.add(Math.floor(indices.getX(i) / stride));
  const point = new THREE.Vector3();
  const boxes = [];
  for (let start = 0; start < positions.count; start += stride) {
    if (indices && !active.has(start / stride)) continue;
    const box = new THREE.Box3();
    for (let i = start; i < Math.min(start + stride, positions.count); i++) {
      box.expandByPoint(
        point.fromBufferAttribute(positions, i).applyMatrix4(mesh.matrixWorld),
      );
    }
    boxes.push(box);
  }
  return boxes;
}

// Each shape uses the same two inner blocks and a different outline. Width,
// height and depth are fractions of the original crown's mapped size.
const crownBase = [
  [0, -0.05, 0, 0.61, 0.6, 0.62],
  [-0.17, -0.29, 0.11, 0.43, 0.32, 0.37],
];

const profiles = [
  // Broad shoulders and a low, off-center crest.
  [
    [-0.27, -0.08, -0.09, 0.39, 0.42, 0.49],
    [0.27, -0.08, 0.06, 0.39, 0.43, 0.47],
    [0.07, -0.09, -0.28, 0.44, 0.43, 0.39],
    [-0.08, -0.06, 0.27, 0.52, 0.42, 0.4],
    [-0.24, 0.17, -0.19, 0.41, 0.27, 0.36],
    [0.26, 0.17, 0.13, 0.37, 0.28, 0.41],
    [-0.24, 0.13, 0.2, 0.34, 0.26, 0.37],
    [0.18, 0.14, -0.24, 0.34, 0.27, 0.34],
    [-0.1, 0.33, -0.03, 0.48, 0.28, 0.44],
    [0.13, 0.27, 0.15, 0.36, 0.3, 0.34],
    [-0.29, 0.28, 0.09, 0.23, 0.2, 0.27],
  ],
  // An upright crown with one tier stepping toward the side.
  [
    [-0.23, -0.1, 0.07, 0.34, 0.39, 0.43],
    [0.25, -0.09, -0.09, 0.39, 0.39, 0.47],
    [-0.09, -0.06, -0.26, 0.39, 0.4, 0.37],
    [0.1, -0.05, 0.26, 0.41, 0.4, 0.38],
    [-0.25, 0.12, -0.13, 0.32, 0.39, 0.4],
    [0.25, 0.16, 0.16, 0.36, 0.37, 0.39],
    [0.03, 0.2, -0.16, 0.44, 0.38, 0.43],
    [-0.14, 0.22, 0.2, 0.37, 0.34, 0.35],
    [0.08, 0.36, 0.02, 0.39, 0.3, 0.41],
    [0.2, 0.4, -0.08, 0.23, 0.22, 0.27],
    [-0.17, 0.31, -0.12, 0.27, 0.23, 0.26],
  ],
  // Two raised lobes give these crowns a split skyline.
  [
    [-0.25, -0.08, -0.16, 0.4, 0.41, 0.43],
    [0.21, -0.09, 0.19, 0.42, 0.42, 0.4],
    [0.07, -0.08, -0.27, 0.41, 0.42, 0.37],
    [-0.12, -0.04, 0.23, 0.42, 0.42, 0.41],
    [0.29, 0.06, -0.12, 0.34, 0.35, 0.34],
    [-0.14, 0.1, 0.24, 0.33, 0.3, 0.37],
    [-0.25, 0.22, -0.12, 0.43, 0.36, 0.43],
    [0.22, 0.23, 0.15, 0.42, 0.35, 0.42],
    [-0.25, 0.37, -0.17, 0.29, 0.24, 0.3],
    [0.28, 0.36, 0.21, 0.28, 0.23, 0.31],
    [-0.18, 0.15, -0.26, 0.32, 0.25, 0.38],
  ],
].map((profile) => [...crownBase, ...profile]);

// Each pair shades one tree from its sheltered lower leaves to new growth.
const palettes = [
  ["#365b3f", "#8aab49"],
  ["#325e4d", "#80aa61"],
  ["#345541", "#6c9b4d"],
  ["#46673f", "#a0b358"],
  ["#345f4d", "#7aaa72"],
  ["#4d6939", "#9eb252"],
].map((pair) => pair.map((color) => new THREE.Color(color)));

export function createBlockCanopies(crowns) {
  const material = sharedFoliageMaterial();
  const blocks = new THREE.InstancedMesh(
    createCanopyVolume(),
    material,
    crowns.length * profiles[0].length,
  );
  blocks.name = "Stepped block canopies";
  blocks.castShadow = true;
  blocks.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  const origin = new THREE.Vector3();
  const tip = new THREE.Vector3();
  const pen = makeCanopyPen(crowns.length, material);
  let index = 0;
  for (const entry of crowns) {
    const center = entry.center.isVector3
      ? entry.center
      : new THREE.Vector3().fromArray(entry.center);
    const size = entry.size.isVector3
      ? entry.size
      : new THREE.Vector3().fromArray(entry.size);
    const seed = Math.round(center.x * 387 + center.z * 541 + 21317);
    const rand = random(seed);
    const detailRand = random(seed ^ 984616);
    const [shade, growth] = palettes[Math.floor(rand() * palettes.length)];
    const heading = -0.55 + (rand() - 0.5) * 0.8;
    const cosine = Math.cos(heading);
    const sine = Math.sin(heading);
    const mirror = rand() < 0.5 ? -1 : 1;
    const profile = profiles[Math.floor(rand() * profiles.length)];
    if (entry.trunk) {
      origin.copy(entry.trunk);
      origin.y = Math.max(
        entry.trunkFloor + 2.1,
        Math.min(
          origin.y - Math.min(0.9, size.y * 0.16),
          center.y - 0.57 * size.y,
        ),
      );
    } else {
      origin.copy(center);
      origin.y -= size.y * 0.49;
    }
    let branches = 0;
    for (const [x, y, z, width, height, depth] of profile) {
      const offsetX = x * size.x * mirror;
      const offsetZ = z * size.z;
      dummy.position.set(
        center.x + offsetX * cosine + offsetZ * sine,
        center.y + y * size.y,
        center.z - offsetX * sine + offsetZ * cosine,
      );
      dummy.rotation.y = heading;
      const spread = 0.93 + rand() * 0.09;
      dummy.scale.set(
        width * size.x * spread,
        height * size.y * spread,
        depth * size.z * spread,
      );
      dummy.updateMatrix();
      blocks.setMatrixAt(index, dummy.matrix);
      const towardTips = THREE.MathUtils.clamp(
        0.22 + (y + 0.29) * 0.83 + (rand() - 0.5) * 0.35,
        0.07,
        0.94,
      );
      tint.copy(shade).lerp(growth, towardTips);
      blocks.setColorAt(index, tint);
      if (Math.abs(x) + Math.abs(z) + Math.max(0, y) > 0.24)
        pen.sprays(dummy, heading, detailRand, tint, growth);
      if (y < -0.035 && Math.abs(x) + Math.abs(z) > 0.23 && branches < 3) {
        tip.copy(dummy.position);
        tip.y += height * size.y * 0.03;
        pen.fork(
          origin,
          tip,
          Math.min(size.x, size.z) * 0.038,
          0.78 + detailRand() * 0.35,
        );
        branches++;
      }
      index++;
    }
  }
  blocks.computeBoundingBox();
  blocks.computeBoundingSphere();
  const root = new THREE.Group();
  root.name = "Block-style tree crowns";
  root.add(blocks);
  pen.addTo(root);
  root.userData = {
    treeCount: crowns.length,
    canopyBlocks: index,
    foliageDrawCalls: 1 + pen.drawCalls,
  };
  return root;
}
