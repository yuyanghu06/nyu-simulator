import * as THREE from "three";
import { facadePoint } from "./wall-panels.js";
import {
  atlasColumns,
  atlasRows,
  atlasTileSize,
  windowAtlasTile,
} from "./facade-glazing.js";

export function geometryBatch() {
  return { p: [], n: [], c: [], index: [], uv: [] };
}

function writeVertex(batch, point, normal, color) {
  batch.p.push(point.x, point.y, point.z);
  batch.n.push(normal.x, normal.y, normal.z);
  batch.c.push(color.r, color.g, color.b);
}

export function addMesh(group, batch, material, name) {
  if (!batch.index.length) return;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(batch.p, 3),
  );
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(batch.n, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(batch.c, 3));
  if (batch.uv.length)
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute(batch.uv, 2));
  geometry.setIndex(batch.index);
  geometry.computeBoundingSphere();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.receiveShadow = true;
  group.add(mesh);
}

export function cladPanel(batches, panel, wall, style) {
  // Thin opaque masonry skin on the source triangles. This adds a surface
  // texture without changing original wall coordinates, collision or roofs.
  const brick =
    style === "rowhouse" || (wall.r > wall.g * 1.35 && style !== "modern");
  const batch = brick ? batches.brick : batches.stone;
  const uScale = brick ? 0.98 : 3.2;
  const vScale = brick ? 0.74 : 2.5;
  const offset = panel.axis.dot(panel.origin);
  panel.triangles.forEach((triangle, i) => {
    const first = batch.p.length / 3;
    triangle.points.forEach((point, j) => {
      const [u] = panel.projected[i][j];
      writeVertex(
        batch,
        point.clone().addScaledVector(panel.normal, 0.032),
        panel.normal,
        wall,
      );
      batch.uv.push((u + offset) / uScale, point.y / vScale);
    });
    batch.index.push(first, first + 1, first + 2);
  });
}

export function quad(
  batch,
  panel,
  u,
  y,
  width,
  height,
  depth,
  color,
  tile = 0,
) {
  if (
    panel.sourceMinY !== undefined &&
    y - height / 2 < panel.sourceMinY &&
    batch.foundation
  )
    batch = batch.foundation;
  const atlasTile = tile ? windowAtlasTile(tile, facadePoint(panel, u, y)) : 0;
  const first = batch.p.length / 3;
  for (const [dx, dy] of [
    [-0.5, -0.5],
    [0.5, -0.5],
    [0.5, 0.5],
    [-0.5, 0.5],
  ]) {
    writeVertex(
      batch,
      facadePoint(panel, u + dx * width, y + dy * height, depth),
      panel.normal,
      color,
    );
    // Stay a half texel inside the selected atlas tile.
    const side = 0.5 / atlasTileSize;
    batch.uv.push(
      ((atlasTile % atlasColumns) + (dx < 0 ? side : 1 - side)) / atlasColumns,
      (Math.floor(atlasTile / atlasColumns) + (dy < 0 ? side : 1 - side)) /
        atlasRows,
    );
  }
  batch.index.push(first, first + 1, first + 2, first, first + 2, first + 3);
}

export function fits(panel, u, y, width, height) {
  if (
    u - width / 2 < panel.minU ||
    u + width / 2 > panel.maxU ||
    y - height / 2 < panel.minY ||
    y + height / 2 > panel.maxY
  )
    return false;
  if (panel.rectangular) return true;
  for (const [dx, dy] of [
    [-0.5, -0.5],
    [0.5, -0.5],
    [0.5, 0.5],
    [-0.5, 0.5],
    [0, 0],
  ]) {
    if (!panel.contains(u + dx * width, y + dy * height)) return false;
  }
  return true;
}

export function awayFromBounds(point, bounds) {
  return (
    bounds &&
    (point.x < bounds.minX ||
      point.x > bounds.maxX ||
      point.z < bounds.minZ ||
      point.z > bounds.maxZ)
  );
}

// A door is useful only when its verified paving approach stays in the playable
// campus and outside an existing building or previously placed solid obstacle.
export function hasSidewalkApproach(
  panel,
  u,
  grade,
  bounds,
  sampleGround,
  isBlocked,
  range,
) {
  for (const distance of [0.8, 1.2, 1.8, 2.5, 3.4, 4, 5].filter(
    (d) => d <= range,
  )) {
    const point = facadePoint(panel, u, panel.minY + grade, distance);
    if (awayFromBounds(point, bounds)) continue;
    const hit = sampleGround(point.x, point.z);
    if (
      hit &&
      /walk|paving/i.test(hit.name) &&
      Math.abs(hit.y - point.y) < 0.2 &&
      !isBlocked?.(point.x, point.z, 0.05)
    )
      return true;
  }
  return false;
}
