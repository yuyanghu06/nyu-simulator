const cellSize = 8;
const triangleSize = 11;

function writeWorldVertex(source, matrix, vertex, target, offset) {
  const x = source.getX(vertex);
  const y = source.getY(vertex);
  const z = source.getZ(vertex);
  target[offset] = matrix[0] * x + matrix[4] * y + matrix[8] * z + matrix[12];
  target[offset + 1] =
    matrix[1] * x + matrix[5] * y + matrix[9] * z + matrix[13];
  target[offset + 2] =
    matrix[2] * x + matrix[6] * y + matrix[10] * z + matrix[14];
}

// Index the already loaded ground triangles so each footstep and prop placement
// only needs to check the surfaces directly under that position.
export function createGroundSampler(meshes) {
  const cells = new Map();
  const names = [];
  const corners = new Float64Array(9);
  const maxTriangles = meshes.reduce(
    (total, { geometry }) =>
      total + (geometry.index?.count ?? geometry.attributes.position.count) / 3,
    0,
  );
  let data = new Float64Array(maxTriangles * triangleSize);
  let offset = 0;
  for (const mesh of meshes) {
    const geometry = mesh.geometry;
    const source = geometry.attributes.position;
    const index = geometry.index;
    const matrix = mesh.matrixWorld.elements;
    const nameIndex = names.push(mesh.name) - 1;
    const count = index?.count ?? source.count;

    for (let i = 0; i < count; i += 3) {
      writeWorldVertex(source, matrix, index?.getX(i) ?? i, corners, 0);
      writeWorldVertex(source, matrix, index?.getX(i + 1) ?? i + 1, corners, 3);
      writeWorldVertex(source, matrix, index?.getX(i + 2) ?? i + 2, corners, 6);
      const [ax, ay, az, bx, by, bz, cx, cy, cz] = corners;
      const uFromX = bz - cz;
      const uFromZ = cx - bx;
      const vFromX = cz - az;
      const vFromZ = ax - cx;
      const determinant = uFromX * vFromZ + uFromZ * (az - cz);
      if (Math.abs(determinant) < 1e-8 || Math.min(ay, by, cy) > 8) continue;

      // Each row holds a reference corner, the edge deltas for the two weights,
      // three heights, the determinant and the surface name's index.
      data[offset] = cx;
      data[offset + 1] = cz;
      data[offset + 2] = uFromX;
      data[offset + 3] = uFromZ;
      data[offset + 4] = vFromX;
      data[offset + 5] = vFromZ;
      data[offset + 6] = ay;
      data[offset + 7] = by;
      data[offset + 8] = cy;
      data[offset + 9] = determinant;
      data[offset + 10] = nameIndex;

      const minX = Math.floor(Math.min(ax, bx, cx) / cellSize);
      const maxX = Math.floor(Math.max(ax, bx, cx) / cellSize);
      const minZ = Math.floor(Math.min(az, bz, cz) / cellSize);
      const maxZ = Math.floor(Math.max(az, bz, cz) / cellSize);
      for (let x = minX; x <= maxX; x++)
        for (let z = minZ; z <= maxZ; z++) {
          const key = `${x}:${z}`;
          if (!cells.has(key)) cells.set(key, []);
          cells.get(key).push(offset);
        }
      offset += triangleSize;
    }
  }
  if (offset < data.length) data = data.slice(0, offset);

  return (x, z) => {
    const key = `${Math.floor(x / cellSize)}:${Math.floor(z / cellSize)}`;
    const triangles = cells.get(key);
    if (!triangles) return null;
    let highest = -Infinity;
    let bestOffset = -1;
    for (const start of triangles) {
      const dx = x - data[start];
      const dz = z - data[start + 1];
      const determinant = data[start + 9];
      const u = (data[start + 2] * dx + data[start + 3] * dz) / determinant;
      const v = (data[start + 4] * dx + data[start + 5] * dz) / determinant;
      const w = 1 - u - v;
      if (Math.min(u, v, w) < -1e-6) continue;
      const y = u * data[start + 6] + v * data[start + 7] + w * data[start + 8];
      if (y >= -1 && y <= 8 && y > highest) {
        highest = y;
        bestOffset = start;
      }
    }
    return bestOffset < 0
      ? null
      : { y: highest, name: names[data[bestOffset + 10]] };
  };
}
