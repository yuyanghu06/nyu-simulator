import * as THREE from "three";
import { facadePoint } from "./wall-panels.js";
import { awayFromBounds, cladPanel } from "./facade-geometry.js";
import { townhouseDetails } from "../data/neighborhood-profiles.js";

/** Complete only recognized houses whose source ground wall floats above paving. */
export function groundTownhouseWall(
  panel,
  profile,
  sampleGround,
  bounds,
  batch,
) {
  if (
    !townhouseDetails[profile?.bin] ||
    profile.type !== "rowhouse" ||
    !panel.rectangular
  )
    return null;
  const mid = (panel.minU + panel.maxU) / 2;
  const base = facadePoint(panel, mid, panel.minY);
  if (base.y > profile.bottom + 0.22 || panel.maxY - panel.minY < 6)
    return null;
  let hit, distance;
  for (const d of [0.35, 0.8, 1.4, 2.1, 3.2, 4, 5]) {
    const point = base.clone().addScaledVector(panel.normal, d);
    if (awayFromBounds(point, bounds)) continue;
    const ground = sampleGround(point.x, point.z);
    const drop = base.y - (ground?.y ?? Infinity);
    if (
      ground &&
      /walk|paving/i.test(ground.name) &&
      drop > 0.05 &&
      drop <= 1.6
    ) {
      hit = ground;
      distance = d;
      break;
    }
  }
  if (!hit) return null;
  const sourceMinY = panel.minY;
  const minY = sourceMinY - (base.y - hit.y) / panel.up.y;
  const corners = [
    [panel.minU, minY],
    [panel.maxU, minY],
    [panel.maxU, sourceMinY],
    [panel.minU, sourceMinY],
  ];
  const projected = [
    [corners[0], corners[1], corners[2]],
    [corners[0], corners[2], corners[3]],
  ];
  const wall = profile.wall ? new THREE.Color(profile.wall) : panel.tint;
  const foundation = {
    ...panel,
    projected,
    triangles: projected.map((points) => ({
      points: points.map(([u, y]) => facadePoint(panel, u, y)),
      normal: panel.normal,
      tint: wall,
    })),
  };
  cladPanel({ brick: batch, stone: batch }, foundation, wall, "rowhouse");
  return {
    panel: {
      ...panel,
      minY,
      sourceMinY,
      contains: (u, y) =>
        panel.contains(u, y) ||
        (u >= panel.minU && u <= panel.maxU && y >= minY && y <= sourceMinY),
    },
    record: {
      id: profile.bin,
      sourceBase: base.toArray(),
      groundedBase: facadePoint(panel, mid, minY).toArray(),
      normal: panel.normal.toArray(),
      sidewalkDistance: distance,
      width: panel.maxU - panel.minU,
      height: base.y - hit.y,
      corners: corners.map(([u, y]) => facadePoint(panel, u, y).toArray()),
    },
  };
}
