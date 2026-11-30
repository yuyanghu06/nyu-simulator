import * as THREE from "three";

const verticalLimit = 0.025;

function vertex(mesh, positions, index, cache) {
  if (!cache[index])
    cache[index] = new THREE.Vector3()
      .fromBufferAttribute(positions, index)
      .applyMatrix4(mesh.matrixWorld);
  return cache[index];
}

function collectTriangles(mesh) {
  const { position, color } = mesh.geometry.attributes;
  const index = mesh.geometry.index;
  const vertices = [];
  const triangles = [];
  for (let i = 0; i < (index?.count ?? position.count); i += 3) {
    const ids = [0, 1, 2].map((j) => index?.getX(i + j) ?? i + j);
    const points = ids.map((id) => vertex(mesh, position, id, vertices));
    const [a, b, c] = points;
    const normal = b.clone().sub(a).cross(c.clone().sub(a));
    if (
      normal.lengthSq() < 1e-8 ||
      Math.abs(normal.normalize().y) > verticalLimit
    )
      continue;
    const tint = color
      ? new THREE.Color().fromBufferAttribute(color, ids[0])
      : new THREE.Color("#b9ae9e");
    triangles.push({ ids, points, normal, tint });
  }
  return triangles;
}

function findPanels(triangles) {
  const parents = triangles.map((_, i) => i);
  const edges = new Map();
  const find = (i) => {
    while (parents[i] !== i) {
      parents[i] = parents[parents[i]];
      i = parents[i];
    }
    return i;
  };
  triangles.forEach(({ ids, normal, tint }, i) => {
    for (let j = 0; j < 3; j++) {
      const a = ids[j];
      const b = ids[(j + 1) % 3];
      const edge = a < b ? `${a}:${b}` : `${b}:${a}`;
      const other = edges.get(edge);
      if (other === undefined) edges.set(edge, i);
      else {
        const neighbor = triangles[other];
        if (normal.dot(neighbor.normal) > 0.9999 && tint.equals(neighbor.tint))
          parents[find(i)] = find(other);
      }
    }
  });
  const panels = new Map();
  triangles.forEach((triangle, i) => {
    const id = find(i);
    if (!panels.has(id)) panels.set(id, []);
    panels.get(id).push(triangle);
  });
  return panels.values();
}

function triangleContains([a, b, c], u, y) {
  const ab = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (u - a[0]);
  const bc = (c[0] - b[0]) * (y - b[1]) - (c[1] - b[1]) * (u - b[0]);
  const ca = (a[0] - c[0]) * (y - c[1]) - (a[1] - c[1]) * (u - c[0]);
  return Math.min(ab, bc, ca) >= -1e-5 || Math.max(ab, bc, ca) <= 1e-5;
}

/** Project contiguous CityGML wall triangles onto their actual facade plane. */
export function collectWallPanels(root) {
  root.updateMatrixWorld(true);
  const panels = [];
  root.traverse((mesh) => {
    if (!mesh.isMesh || mesh.name !== "wall" || !mesh.visible) return;
    for (const triangles of findPanels(collectTriangles(mesh))) {
      const { tint, normal, points } = triangles[0];
      // Use an orthonormal frame even if the house wall leans by a few degrees.
      const axis = new THREE.Vector3(normal.z, 0, -normal.x).normalize();
      const up = normal.clone().cross(axis);
      const origin = points[0];
      const projected = triangles.map((triangle) =>
        triangle.points.map((p) => {
          const delta = p.clone().sub(origin);
          return [axis.dot(delta), up.dot(delta)];
        }),
      );
      const extents = projected.flat();
      const minU = Math.min(...extents.map(([u]) => u));
      const maxU = Math.max(...extents.map(([u]) => u));
      const minY = Math.min(...extents.map(([, y]) => y));
      const maxY = Math.max(...extents.map(([, y]) => y));
      const contains = (u, y) =>
        projected.some((triangle) => triangleContains(triangle, u, y));
      const area = projected.reduce(
        (sum, [[a, b], [c, d], [e, f]]) =>
          sum + Math.abs((c - a) * (f - b) - (d - b) * (e - a)) * 0.5,
        0,
      );
      const rect = (maxU - minU) * (maxY - minY);
      panels.push({
        triangles,
        projected,
        tint,
        normal,
        axis,
        up,
        origin,
        minU,
        maxU,
        minY,
        maxY,
        rectangular: rect > 0 && Math.abs(area - rect) < rect * 0.001,
        contains,
      });
    }
  });
  return panels;
}

export function facadePoint(panel, u, y, depth = 0) {
  return panel.origin
    .clone()
    .addScaledVector(panel.axis, u)
    .addScaledVector(panel.up, y)
    .addScaledVector(panel.normal, depth);
}
