import * as THREE from "three";

// Original tree locations and trunks come from the NYU map. Only the simplified
// crown meshes are exchanged for stepped groups of solid foliage blocks.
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
  treeRoot.traverse((mesh) => {
    if (!mesh.isMesh || mesh.isInstancedMesh) return;
    if (merged) {
      if (!/^Park_vegetation_leaf/.test(mesh.name)) return;
      // Each source tree crown was baked as 240 non-indexed vertices. Recover
      // those original crowns from the merged GLB; its retained index buffer
      // identifies which trees are inside the loaded campus rectangle.
      const positions = mesh.geometry.attributes.position;
      const active = new Set();
      const indices = mesh.geometry.index;
      if (indices)
        for (let i = 0; i < indices.count; i++)
          active.add(Math.floor(indices.getX(i) / 240));
      const point = new THREE.Vector3();
      for (let start = 0; start < positions.count; start += 240) {
        if (indices && !active.has(start / 240)) continue;
        const box = new THREE.Box3();
        for (let i = start; i < Math.min(start + 240, positions.count); i++) {
          box.expandByPoint(
            point
              .fromBufferAttribute(positions, i)
              .applyMatrix4(mesh.matrixWorld),
          );
        }
        crowns.push({
          center: box.getCenter(new THREE.Vector3()),
          size: box.getSize(new THREE.Vector3()),
        });
      }
      mesh.visible = false;
      mesh.castShadow = false;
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
  return createBlockCanopies(crowns);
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
  ["#425e37", "#849b50"],
  ["#456451", "#86a46a"],
  ["#3b5c40", "#75994e"],
  ["#546443", "#a3ad63"],
  ["#3c624c", "#78a276"],
  ["#5a6a3d", "#a0a561"],
].map((pair) => pair.map((color) => new THREE.Color(color)));

function canopyGeometry() {
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const positions = geometry.attributes.position;
  const colors = new Float32Array(positions.count * 3);
  for (let i = 0; i < positions.count; i++) {
    const height = positions.getY(i) + 0.5;
    // Soften the flat faces a little without rounding off the block silhouette.
    colors.set(
      [0.78 + height * 0.26, 0.83 + height * 0.21, 0.89 + height * 0.14],
      i * 3,
    );
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return geometry;
}

export function createBlockCanopies(crowns) {
  const blocks = new THREE.InstancedMesh(
    canopyGeometry(),
    new THREE.MeshStandardMaterial({ roughness: 0.92, vertexColors: true }),
    crowns.length * profiles[0].length,
  );
  blocks.name = "Stepped block canopies";
  blocks.castShadow = true;
  blocks.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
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
    const [shade, growth] = palettes[Math.floor(rand() * palettes.length)];
    const heading = -0.55 + (rand() - 0.5) * 0.8;
    const cosine = Math.cos(heading);
    const sine = Math.sin(heading);
    const mirror = rand() < 0.5 ? -1 : 1;
    const profile = profiles[Math.floor(rand() * profiles.length)];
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
      blocks.setColorAt(index, tint.copy(shade).lerp(growth, towardTips));
      index++;
    }
  }
  blocks.computeBoundingBox();
  blocks.computeBoundingSphere();
  const root = new THREE.Group();
  root.name = "Block-style tree crowns";
  root.add(blocks);
  root.userData = {
    treeCount: crowns.length,
    canopyBlocks: index,
    foliageDrawCalls: 1,
  };
  return root;
}
