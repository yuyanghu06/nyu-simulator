import * as THREE from "three";
import { facadePoint } from "./wall-panels.js";
import { awayFromBounds, cladPanel } from "./facade-geometry.js";

const sceneFloor = -0.13;
export const minimumBaseGap = 0.07;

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

// A retained wall can straddle the map cutoff. Its visible end still needs
// support even when the midpoint of the original panel is beyond the map.
function clipBaseSpan(panel, bounds) {
  if (!bounds) return panel;
  const origin = facadePoint(panel, 0, panel.minY);
  let { minU, maxU } = panel;
  for (const [axis, low, high] of [
    ["x", bounds.minX, bounds.maxX],
    ["z", bounds.minZ, bounds.maxZ],
  ]) {
    const direction = panel.axis[axis];
    if (Math.abs(direction) < 1e-8) {
      if (origin[axis] < low || origin[axis] > high) return null;
      continue;
    }
    const a = (low - origin[axis]) / direction;
    const b = (high - origin[axis]) / direction;
    minU = Math.max(minU, Math.min(a, b));
    maxU = Math.min(maxU, Math.max(a, b));
  }
  return maxU - minU >= 0.12 ? { ...panel, minU, maxU } : null;
}

function basePanel(panel, lo) {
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
  return {
    ...panel,
    minY: lo,
    maxY: hi,
    rectangular: true,
    projected,
    triangles: projected.map((points) => ({
      points: points.map(([u, y]) => facadePoint(panel, u, y)),
    })),
  };
}

export function groundMappedWall(
  source,
  wall,
  style,
  onSourceFloor,
  groundAt,
  bounds,
  batches,
) {
  if (Math.abs(source.normal.y) > 0.005) return null;
  const panel = clipBaseSpan(source, bounds);
  if (!panel) return null;
  const mid = (panel.minU + panel.maxU) / 2;
  const base = facadePoint(panel, mid, panel.minY);
  if (base.y < sceneFloor + minimumBaseGap || base.y > 7.5) return null;
  const fullFloor = onSourceFloor(source);
  const clipped = panel.minU !== source.minU || panel.maxU !== source.maxU;
  if (!fullFloor && (!clipped || !onSourceFloor(panel))) return null;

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
  const elevation = best?.y ?? sceneFloor;
  const drop = base.y - elevation;
  if (drop < minimumBaseGap || drop > 6.5) return null;

  const lo = panel.minY - drop / panel.up.y;
  // The city loader retains whole triangles at the visible map edge. Continue
  // the verified source wall beneath those visible ends, including the grade
  // difference between the outside pavement and the ground directly below it.
  const support = fullFloor ? source : panel;
  const supportBottom = Math.min(elevation, sceneFloor - 0.02);
  const supportLo = panel.minY - (base.y - supportBottom) / panel.up.y;
  cladPanel(batches, basePanel(support, supportLo), wall, style.type);
  return {
    fill: basePanel(panel, lo),
    drop,
    sidewalk: !!best,
    distance: best?.distance,
    base: facadePoint(panel, mid, lo),
  };
}
