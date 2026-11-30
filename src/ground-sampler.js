// Index the already loaded ground triangles so each footstep and prop placement
// only needs to check the surfaces directly under that position.
export function createGroundSampler(meshes) {
  const cellSize = 8;
  const cells = new Map();
  const vertices = [];
  for (const mesh of meshes) {
    const geometry = mesh.geometry;
    const source = geometry.attributes.position;
    const index = geometry.index;
    const matrix = mesh.matrixWorld.elements;
    for (let i = 0; i < source.count; i++) {
      const x = source.getX(i);
      const y = source.getY(i);
      const z = source.getZ(i);
      vertices[i] = [
        matrix[0] * x + matrix[4] * y + matrix[8] * z + matrix[12],
        matrix[1] * x + matrix[5] * y + matrix[9] * z + matrix[13],
        matrix[2] * x + matrix[6] * y + matrix[10] * z + matrix[14],
      ];
    }
    const count = index?.count ?? source.count;
    for (let i = 0; i < count; i += 3) {
      const a = vertices[index?.getX(i) ?? i];
      const b = vertices[index?.getX(i + 1) ?? i + 1];
      const c = vertices[index?.getX(i + 2) ?? i + 2];
      const [ax, ay, az] = a;
      const [bx, by, bz] = b;
      const [cx, cy, cz] = c;
      const determinant = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
      if (Math.abs(determinant) < 1e-8 || Math.min(ay, by, cy) > 8) continue;
      const triangle = { a, b, c, determinant, name: mesh.name };
      const minX = Math.floor(Math.min(ax, bx, cx) / cellSize);
      const maxX = Math.floor(Math.max(ax, bx, cx) / cellSize);
      const minZ = Math.floor(Math.min(az, bz, cz) / cellSize);
      const maxZ = Math.floor(Math.max(az, bz, cz) / cellSize);
      for (let x = minX; x <= maxX; x++)
        for (let z = minZ; z <= maxZ; z++) {
          const key = `${x}:${z}`;
          if (!cells.has(key)) cells.set(key, []);
          cells.get(key).push(triangle);
        }
    }
  }

  return (x, z) => {
    const key = `${Math.floor(x / cellSize)}:${Math.floor(z / cellSize)}`;
    const triangles = cells.get(key);
    if (!triangles) return null;
    let highest = null;
    for (const { a, b, c, determinant, name } of triangles) {
      const [ax, ay, az] = a;
      const [bx, by, bz] = b;
      const [cx, cy, cz] = c;
      const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / determinant;
      const v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / determinant;
      const w = 1 - u - v;
      if (Math.min(u, v, w) < -1e-6) continue;
      const y = u * ay + v * by + w * cy;
      if (y >= -1 && y <= 8 && (!highest || y > highest.y))
        highest = { y, name };
    }
    return highest;
  };
}
