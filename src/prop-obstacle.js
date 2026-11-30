import * as THREE from "three";

const identity = new THREE.Matrix4();

/** Project a box through the same ground-plane transform used by its model. */
export function boxObstacle(
  { min, max },
  frame = identity,
  { camera = true, source } = {},
) {
  // Signs and other single-face geometry still have a solid collision edge.
  const thickness = 0.006;
  const left = min.x - thickness;
  const right = max.x + thickness;
  const near = min.z - thickness;
  const far = max.z + thickness;
  const point = new THREE.Vector3();
  const polygon = [
    [left, near],
    [right, near],
    [right, far],
    [left, far],
  ].map(([x, z]) => {
    point.set(x, 0, z).applyMatrix4(frame);
    return [point.x, point.z];
  });
  return {
    polygon,
    bottom: point.set(0, min.y, 0).applyMatrix4(frame).y,
    top: point.set(0, max.y, 0).applyMatrix4(frame).y,
    camera,
    source,
  };
}

/** Enclose the rendered radius between the sides of a low-cost polygon. */
export function circleObstacle(
  x,
  z,
  radius,
  bottom,
  top,
  { camera = true, source } = {},
) {
  const sides = 12;
  const corners = radius / Math.cos(Math.PI / sides);
  return {
    polygon: Array.from({ length: sides }, (_, side) => {
      const angle = (side * Math.PI * 2) / sides;
      return [x + Math.cos(angle) * corners, z + Math.sin(angle) * corners];
    }),
    bottom,
    top,
    camera,
    source,
  };
}
