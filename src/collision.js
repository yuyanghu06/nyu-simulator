import { createGroundSampler } from "./ground-sampler.js";

function inside(x, z, polygon) {
  let hit = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [ax, az] = polygon[j],
      [bx, bz] = polygon[i];
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax)
      hit = !hit;
  }
  return hit;
}

function touches(x, z, radius, polygon) {
  if (inside(x, z, polygon)) return true;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [ax, az] = polygon[j],
      [bx, bz] = polygon[i];
    const dx = bx - ax,
      dz = bz - az;
    const t = Math.max(
      0,
      Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)),
    );
    if (Math.hypot(x - ax - dx * t, z - az - dz * t) < radius) return true;
  }
  return false;
}

export function createCollision(footprints, groundMeshes, bounds) {
  const grid = new Map(),
    cellSize = 24;
  function indexPolygon(polygon) {
    const xs = polygon.map((p) => p[0]),
      zs = polygon.map((p) => p[1]);
    for (
      let x = Math.floor(Math.min(...xs) / cellSize);
      x <= Math.floor(Math.max(...xs) / cellSize);
      x++
    ) {
      for (
        let z = Math.floor(Math.min(...zs) / cellSize);
        z <= Math.floor(Math.max(...zs) / cellSize);
        z++
      ) {
        const key = `${x}:${z}`;
        if (!grid.has(key)) grid.set(key, []);
        grid.get(key).push(polygon);
      }
    }
  }
  for (const polygon of footprints) indexPolygon(polygon);
  const sampleGround = createGroundSampler(groundMeshes);
  return {
    footprints,
    sampleGround,
    addObstacles(polygons) {
      for (const polygon of polygons) indexPolygon(polygon);
    },
    isBlocked(x, z, radius = 0.45) {
      if (
        x - radius < bounds.minX ||
        x + radius > bounds.maxX ||
        z - radius < bounds.minZ ||
        z + radius > bounds.maxZ
      )
        return true;
      const candidates = new Set();
      for (
        let cx = Math.floor((x - radius) / cellSize);
        cx <= Math.floor((x + radius) / cellSize);
        cx++
      ) {
        for (
          let cz = Math.floor((z - radius) / cellSize);
          cz <= Math.floor((z + radius) / cellSize);
          cz++
        ) {
          for (const p of grid.get(`${cx}:${cz}`) || []) candidates.add(p);
        }
      }
      return [...candidates].some((p) => touches(x, z, radius, p));
    },
    groundHeight(x, z) {
      const ground = sampleGround(x, z);
      return ground ? Math.max(0.02, ground.y) : 0.16;
    },
  };
}
