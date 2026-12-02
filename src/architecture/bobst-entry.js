import * as THREE from "three";
import { boxObstacle } from "../prop-obstacle.js";
import { createBobstInterior } from "./bobst-interior.js";

const floorHeight = 0.18;
const roomHalfWidth = 23;
const roomBack = 22;

function shellObstacles(entry) {
  const box = (left, right, front, back) =>
    new THREE.Box3(
      new THREE.Vector3(left, -1, front),
      new THREE.Vector3(right, 51, back),
    );
  // Keep the blocked areas of the old footprint around the finished room.
  // The north wall follows the bronze vestibules and leaves one bay open.
  const front = entry.z - 0.04;
  const back = entry.z + 0.2;
  return [
    box(-28.58, -roomHalfWidth, -31.52, 31.52),
    box(roomHalfWidth, 28.58, -31.52, 31.52),
    box(-roomHalfWidth, roomHalfWidth, roomBack, 31.52),
    box(-roomHalfWidth, entry.x - entry.halfWidth, front, back),
    box(entry.x + entry.halfWidth, roomHalfWidth, front, back),
  ];
}

export function fitBobstInterior(building, footprints) {
  const entry = building.userData.openBay;
  const { root, floor, obstacles } = createBobstInterior({
    entryX: entry.x,
    entryZ: entry.z,
  });
  // The imported shell is scaled differently along each axis. Build the room
  // in meters and cancel that scale while keeping the shell's position and yaw.
  root.position.y = (floorHeight - building.position.y) / building.scale.y;
  root.scale.set(
    1 / building.scale.x,
    1 / building.scale.y,
    1 / building.scale.z,
  );
  root.traverse((object) => {
    if (object.isMesh) object.receiveShadow = true;
  });
  building.add(root);
  root.updateWorldMatrix(true, true);

  // The mapped footprint list has no building IDs. Identify Bobst by its
  // surveyed northwest corner at Washington Square South.
  const footprint = footprints.find((polygon) =>
    polygon.some(([x, z]) => x === 2.725 && z === 112.531),
  );
  const walls = shellObstacles(entry).map((box) =>
    boxObstacle(box, root.matrixWorld, { source: "bobst-shell" }),
  );
  const furnishings = obstacles.map((box) =>
    boxObstacle(box, root.matrixWorld, {
      source: "bobst-interior",
      camera: box.max.y > 1.3,
    }),
  );

  const local = new THREE.Vector3();
  const inverse = root.matrixWorld.clone().invert();
  return {
    root,
    floor,
    footprint,
    obstacles: [...walls, ...furnishings],
    spawn: root
      .localToWorld(new THREE.Vector3(entry.x, 0, entry.z - 3.4))
      .toArray(),
    arrivalYaw: building.rotation.y + Math.PI,
    contains(position) {
      local.copy(position).applyMatrix4(inverse);
      return (
        Math.abs(local.x) < roomHalfWidth &&
        local.z > entry.z + 0.4 &&
        local.z < roomBack
      );
    },
  };
}
