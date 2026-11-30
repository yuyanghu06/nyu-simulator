import { createGroundSampler } from "./ground-sampler.js";

export const PLAYER_HEIGHT = 1.92;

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
    obstacles = [],
    cellSize = 24;
  function indexObstacle(shape, camera) {
    const obstacle = Array.isArray(shape) ? { polygon: shape } : shape;
    const { polygon } = obstacle;
    const entry = {
      bottom: -Infinity,
      top: Infinity,
      camera,
      ...obstacle,
    };
    obstacles.push(entry);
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
        grid.get(key).push(entry);
      }
    }
  }
  for (const polygon of footprints) indexObstacle(polygon, true);
  const sampleGround = createGroundSampler(groundMeshes);
  function groundHeight(x, z) {
    const ground = sampleGround(x, z);
    return ground ? Math.max(0.02, ground.y) : 0.16;
  }
  function isBlocked(
    x,
    z,
    radius = 0.45,
    {
      camera = false,
      bottom = groundHeight(x, z),
      top = bottom + PLAYER_HEIGHT,
      ignorePolygon,
    } = {},
  ) {
    if (
      x - radius < bounds.minX ||
      x + radius > bounds.maxX ||
      z - radius < bounds.minZ ||
      z + radius > bounds.maxZ
    )
      return true;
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
        for (const obstacle of grid.get(`${cx}:${cz}`) ?? []) {
          if (
            obstacle.polygon !== ignorePolygon &&
            (!camera || obstacle.camera) &&
            bottom < obstacle.top &&
            top > obstacle.bottom &&
            touches(x, z, radius, obstacle.polygon)
          )
            return true;
        }
      }
    }
    return false;
  }
  function openGround(x, z, radius, height) {
    const ground = sampleGround(x, z);
    if (!ground) return null;
    const bottom = Math.max(0.02, ground.y);
    return isBlocked(x, z, radius, { bottom, top: bottom + height })
      ? null
      : [x, bottom, z];
  }
  return {
    footprints,
    obstacles,
    sampleGround,
    isBlocked,
    addObstacles(shapes, { camera = true } = {}) {
      for (const shape of shapes) indexObstacle(shape, camera);
    },
    findOpenGround([x, , z], radius, height) {
      const direct = openGround(x, z, radius, height);
      if (direct) return direct;
      for (let reach = 0.5; reach <= 12; reach += 0.5) {
        const samples = Math.max(8, Math.ceil((2 * Math.PI * reach) / 0.6));
        for (let i = 0; i < samples; i++) {
          const angle = (i * 2 * Math.PI) / samples;
          const candidate = openGround(
            x + Math.cos(angle) * reach,
            z + Math.sin(angle) * reach,
            radius,
            height,
          );
          if (candidate) return candidate;
        }
      }
      return null;
    },
    groundHeight,
  };
}
