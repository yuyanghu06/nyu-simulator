import * as THREE from "three";
import { boxObstacle, circleObstacle } from "./prop-obstacle.js";

// The merged park model keeps its original vertex groups after clipping.
// Its index lists which individual trunks and shrubs are still displayed.
function mergedVegetation(mesh) {
  const trunk = mesh.name === "Park_vegetation_trunk";
  const stride = trunk ? 84 : 120;
  const positions = mesh.geometry.attributes.position;
  const indices = mesh.geometry.index;
  const boxes = new Map();
  const point = new THREE.Vector3();
  for (let i = 0; i < indices.count; i++) {
    const vertex = indices.getX(i);
    const group = Math.floor(vertex / stride);
    if (!boxes.has(group)) boxes.set(group, new THREE.Box3());
    boxes
      .get(group)
      .expandByPoint(
        point
          .fromBufferAttribute(positions, vertex)
          .applyMatrix4(mesh.matrixWorld),
      );
  }
  return [...boxes.values()];
}

export function createMappedVegetationObstacles(root) {
  const source = root.name;
  const merged = source === "park-vegetation";
  const obstacles = [];
  root.traverseVisible((mesh) => {
    if (!mesh.isMesh) return;
    const trunk = merged
      ? mesh.name === "Park_vegetation_trunk"
      : mesh.geometry.attributes.position.count === 46;
    if (!trunk && mesh.name !== "Park_vegetation_shrub") return;
    const boxes = merged
      ? mergedVegetation(mesh)
      : [new THREE.Box3().setFromObject(mesh, true)];
    for (const bounds of boxes) {
      const { min, max } = bounds;
      if (max.y - min.y < 0.45 || max.x === min.x || max.z === min.z) continue;
      const obstacle = trunk
        ? circleObstacle(
            (min.x + max.x) / 2,
            (min.z + max.z) / 2,
            Math.hypot(max.x - min.x, max.z - min.z) / 2,
            min.y,
            max.y,
            { source },
          )
        : boxObstacle(bounds, undefined, { source });
      obstacles.push(obstacle);
    }
  });
  return obstacles;
}

export function createCanopyObstacles(root) {
  const canopy = root.getObjectByName("Stepped block canopies");
  canopy.geometry.computeBoundingBox();
  const instance = new THREE.Matrix4();
  const worldMatrix = new THREE.Matrix4();
  return Array.from({ length: canopy.count }, (_, i) => {
    canopy.getMatrixAt(i, instance);
    worldMatrix.multiplyMatrices(canopy.matrixWorld, instance);
    return boxObstacle(canopy.geometry.boundingBox, worldMatrix, {
      source: `Canopy: ${root.name}`,
    });
  });
}
