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

// Lower lobes and an offset top break up the outline while each tree remains
// a small group of blocks. Dimensions are fractions of the original crown.
const lobes = [
  [0, -0.05, 0, 0.61, 0.6, 0.62],
  [-0.28, -0.08, -0.1, 0.38, 0.44, 0.5],
  [0.26, -0.1, 0.11, 0.4, 0.46, 0.43],
  [0.13, -0.1, -0.29, 0.47, 0.4, 0.38],
  [-0.14, -0.02, 0.27, 0.49, 0.44, 0.42],
  [-0.17, 0.27, -0.16, 0.42, 0.37, 0.43],
  [0.16, 0.28, 0.13, 0.44, 0.39, 0.43],
  [0.05, 0.4, -0.04, 0.36, 0.2, 0.38],
  [-0.17, -0.29, 0.11, 0.43, 0.32, 0.37],
  [0.19, 0.12, -0.2, 0.37, 0.4, 0.41],
  [-0.23, 0.11, 0.18, 0.42, 0.4, 0.43],
];

const greens = ["#617849", "#6c8544", "#50683c", "#7e8b48", "#779351"];

export function createBlockCanopies(crowns) {
  const blocks = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ roughness: 0.92 }),
    crowns.length * lobes.length,
  );
  blocks.name = "Stepped block canopies";
  blocks.castShadow = true;
  blocks.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const palette = greens.map((color) => new THREE.Color(color));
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
    const treeShade = palette[Math.floor(rand() * palette.length)];
    const heading = -0.55 + (rand() - 0.5) * 0.8;
    const cosine = Math.cos(heading);
    const sine = Math.sin(heading);
    const mirror = rand() < 0.5 ? -1 : 1;
    for (const [x, y, z, width, height, depth] of lobes) {
      const offsetX = x * size.x * mirror;
      const offsetZ = z * size.z;
      dummy.position.set(
        center.x + offsetX * cosine + offsetZ * sine,
        center.y + y * size.y,
        center.z - offsetX * sine + offsetZ * cosine,
      );
      dummy.rotation.y = heading;
      const spread = 0.87 + rand() * 0.16;
      dummy.scale.set(
        width * size.x * spread,
        height * size.y * spread,
        depth * size.z * spread,
      );
      dummy.updateMatrix();
      blocks.setMatrixAt(index, dummy.matrix);
      const shade = 0.85 + rand() * 0.15 + (y + 0.29) * 0.22;
      blocks.setColorAt(index, tint.copy(treeShade).multiplyScalar(shade));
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
