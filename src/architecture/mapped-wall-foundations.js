import * as THREE from "three";
import { facadePoint } from "./wall-panels.js";
import { awayFromBounds, cladPanel } from "./facade-geometry.js";

// Match the wall to the tile's original building floor, before sampling the
// separate playable pavement. Roof tiers do not share this lower edge.
export function makeSourceFloorCheck(tile) {
  const floor = tile.getObjectByName("ground");
  const ray = new THREE.Raycaster(
    undefined,
    new THREE.Vector3(0, -1, 0),
    0,
    0.16,
  );
  return (panel) =>
    !!floor?.visible &&
    [0.1, 0.5, 0.9].every((t) => {
      const u = THREE.MathUtils.lerp(panel.minU, panel.maxU, t);
      if (!panel.contains(u, panel.minY + 0.005)) return false;
      const base = facadePoint(panel, u, panel.minY, -0.015);
      ray.ray.origin.copy(base);
      ray.ray.origin.y += 0.08;
      return ray
        .intersectObject(floor, false)
        .some(({ point }) => Math.abs(point.y - base.y) < 0.035);
    });
}

export function groundMappedWall(
  panel,
  wall,
  style,
  onSourceFloor,
  groundAt,
  bounds,
  batches,
) {
  const width = panel.maxU - panel.minU;
  const mid = (panel.minU + panel.maxU) / 2;
  const base = facadePoint(panel, mid, panel.minY);
  if (
    width < 0.35 ||
    base.y < 0.47 ||
    base.y > 7.5 ||
    Math.abs(panel.normal.y) > 0.005
  )
    return null;
  if (awayFromBounds(base, bounds) || !onSourceFloor(panel)) return null;

  let best;
  for (const d of [0.2, 0.6, 1.2, 2, 3, 4, 5]) {
    const point = facadePoint(panel, mid, panel.minY, d);
    const hit = groundAt(point.x, point.z);
    if (
      !awayFromBounds(point, bounds) &&
      hit &&
      /walk|paving|curb/i.test(hit.name)
    ) {
      best = { y: hit.y, distance: d };
      break;
    }
  }
  // Back/party walls can be over an unmapped lot. The shared scene floor
  // under that lot closes the underside at the same footprint.
  const elevation = best?.y ?? -0.13;
  const drop = base.y - elevation;
  if (drop < 0.29 || drop > 6.5) return null;

  const lo = panel.minY - drop / panel.up.y;
  const hi = panel.minY;
  const projected = [
    [
      [panel.minU, lo],
      [panel.maxU, lo],
      [panel.maxU, hi],
    ],
    [
      [panel.minU, lo],
      [panel.maxU, hi],
      [panel.minU, hi],
    ],
  ];
  const fill = {
    ...panel,
    minY: lo,
    maxY: hi,
    rectangular: true,
    projected,
    triangles: projected.map((points) => ({
      points: points.map(([u, y]) => facadePoint(panel, u, y)),
    })),
  };
  cladPanel(batches, fill, wall, style.type);
  return {
    fill,
    drop,
    sidewalk: !!best,
    distance: best?.distance,
    base: facadePoint(panel, mid, lo),
  };
}
