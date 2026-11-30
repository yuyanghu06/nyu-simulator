import * as THREE from "three";
import buildings from "../data/facade-profiles.json" with { type: "json" };

function contains(ring, x, z) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[j];
    const [c, d] = ring[i];
    if (b > z !== d > z && x < a + ((z - b) * (c - a)) / (d - b))
      inside = !inside;
  }
  return inside;
}

function wallDistance(ring, x, z) {
  let distance = Infinity;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[j];
    const [c, d] = ring[i];
    const dx = c - a;
    const dz = d - b;
    const t = THREE.MathUtils.clamp(
      ((x - a) * dx + (z - b) * dz) / (dx ** 2 + dz ** 2 || 1),
      0,
      1,
    );
    distance = Math.min(distance, Math.hypot(x - a - t * dx, z - b - t * dz));
  }
  return distance;
}

function facadeStyle(profile, x, y, z) {
  const wing = profile?.wing;
  if (
    wing &&
    y <= wing.top + 0.05 &&
    (contains(wing.footprint, x, z) ||
      wallDistance(wing.footprint, x, z) < 0.08)
  ) {
    return { ...profile, type: "rowhouse", wall: wing.wall };
  }
  return profile;
}

export function getFacadeProfile(tile) {
  const profiles = buildings
    .filter((profile) => profile.tile === tile)
    .map((profile) => {
      const points = profile.ground.flat();
      const xs = points.map(([x]) => x);
      const zs = points.map(([, z]) => z);
      return {
        ...profile,
        minX: Math.min(...xs) - 0.08,
        maxX: Math.max(...xs) + 0.08,
        minZ: Math.min(...zs) - 0.08,
        maxZ: Math.max(...zs) + 0.08,
      };
    });
  return (x, y, z) => {
    let best;
    let nearest = 0.08;
    for (const profile of profiles) {
      if (
        x < profile.minX ||
        x > profile.maxX ||
        z < profile.minZ ||
        z > profile.maxZ ||
        y < profile.bottom - 0.2
      )
        continue;
      if (profile.ground.some((ring) => contains(ring, x, z)))
        return facadeStyle(profile, x, y, z);
      for (const ring of profile.ground) {
        const distance = wallDistance(ring, x, z);
        if (distance < nearest) {
          nearest = distance;
          best = profile;
        }
      }
    }
    return facadeStyle(best, x, y, z);
  };
}

export function colorMappedWalls(root, styleAt) {
  const changed = new Set();
  const worldPoint = new THREE.Vector3();
  const center = new THREE.Vector3();
  const color = new THREE.Color();
  const indices = [0, 0, 0];
  root.traverse((wall) => {
    if (!wall.isMesh || wall.name !== "wall" || !wall.visible) return;
    const { position, color: vertices } = wall.geometry.attributes;
    const index = wall.geometry.index;
    for (let i = 0; i < index.count; i += 3) {
      center.set(0, 0, 0);
      for (let j = 0; j < 3; j++) {
        indices[j] = index.getX(i + j);
        worldPoint
          .fromBufferAttribute(position, indices[j])
          .applyMatrix4(wall.matrixWorld);
        center.add(worldPoint);
      }
      center.multiplyScalar(1 / 3);
      const profile = styleAt(center.x, center.y, center.z);
      if (!profile?.wall) continue;
      color.set(profile.wall);
      for (const vertex of indices)
        vertices.setXYZ(vertex, color.r, color.g, color.b);
      changed.add(profile.bin);
    }
    vertices.needsUpdate = true;
  });
  return changed.size;
}
