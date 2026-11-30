import * as THREE from "three";
import { facadePoint } from "./wall-panels.js";
import { quad, fits, awayFromBounds } from "./facade-geometry.js";
import { windowTile } from "./window-art.js";
const trimLight = new THREE.Color("#e6dac7");

// Preserve the previously accepted NYU context treatment.
function pedestrianGrade(panel, u, sampleGround) {
  const base = facadePoint(panel, u, panel.minY);
  for (const distance of [0.35, 0.8, 1.4, 2.1, 3.2]) {
    const point = base.clone().addScaledVector(panel.normal, distance);
    const hit = sampleGround(point.x, point.z);
    if (hit && /walk|paving/i.test(hit.name)) {
      const rise = hit.y - base.y;
      return rise >= -0.45 && rise <= 1.15 ? Math.max(0, rise) : null;
    }
  }
  return null;
}

export function fitCampusContext(
  batch,
  panel,
  wall,
  style,
  bounds,
  stats,
  sampleGround,
  frameWindow,
) {
  const width = panel.maxU - panel.minU;
  const height = panel.maxY - panel.minY;
  if (width < 1.15 || height < 3.7) return;
  const midU = (panel.minU + panel.maxU) / 2;
  const center = facadePoint(panel, midU, (panel.minY + panel.maxY) / 2);
  const frontage = pedestrianGrade(panel, midU, sampleGround) !== null;
  const modern = style === "modern" || style === "tower";
  const campus = style === "campus";
  const rowhouse = style === "rowhouse";
  const setback = frontage ? 0.43 : 0.8;
  const groundHeight = frontage
    ? Math.min(modern || campus ? 4.2 : 3.42, height * 0.66)
    : 0;
  const occupied = height - groundHeight;
  const floorHeight = campus ? 3.63 : modern ? 3.48 : 3.08;
  const floors =
    occupied < 2.05 ? 0 : Math.max(1, Math.round(occupied / floorHeight));
  const columnWidth = campus ? 2.46 : modern ? 2.47 : rowhouse ? 1.76 : 1.94;
  const columns = Math.max(1, Math.round((width - setback * 2) / columnWidth));
  const bay = (width - setback * 2) / columns;
  const story = occupied / Math.max(1, floors);
  const sill = wall.clone().lerp(trimLight, 0.42);
  const paneTint = new THREE.Color("#ffffff").lerp(wall, 0.18);
  const start = panel.minU + setback + bay / 2;
  const previousCount = stats.windows;
  const seed = Math.abs(Math.floor(center.x * 403 + center.z * 911));
  for (let row = 0; row < floors; row++) {
    const y = panel.minY + groundHeight + (row + 0.53) * story;
    for (let column = 0; column < columns; column++) {
      const u = start + column * bay;
      const w = Math.min(
        modern ? 1.92 : campus ? 1.59 : 1.34,
        bay * (modern ? 0.79 : campus ? 0.69 : 0.64),
      );
      const h = Math.min(
        modern ? 2.18 : campus ? 2.16 : rowhouse ? 1.98 : 1.86,
        story * (modern ? 0.7 : campus ? 0.64 : rowhouse ? 0.63 : 0.59),
      );
      if (
        w < 0.38 ||
        !fits(panel, u, y, w + 0.2, h + 0.25) ||
        awayFromBounds(facadePoint(panel, u, y), bounds)
      )
        continue;
      const variation = seed + row * 13 + column * 7;
      const tile = windowTile(style, variation);
      frameWindow(u, y, w, h, row);
      quad(batch, panel, u, y, w, h, 0.092, paneTint, tile);
      if (row < 2 && (campus || rowhouse))
        quad(batch, panel, u, y - h / 2 - 0.04, w + 0.16, 0.09, 0.14, sill);
      stats.windows++;
    }
  }

  // A continuous street-level base and one entrance read from walking height.
  if (groundHeight >= 2.55) {
    const storefront =
      width >= 7.5 && !campus && (rowhouse ? seed % 3 === 0 : seed % 4 === 0);
    const frontColumns = storefront
      ? Math.max(1, Math.floor(width / 3.1))
      : columns;
    const groundBay = (width - setback * 2) / frontColumns;
    for (let column = 0; column < frontColumns; column++) {
      const u = panel.minU + setback + groundBay * (column + 0.5);
      const grade = pedestrianGrade(panel, u, sampleGround);
      const shopBay = storefront && grade !== null;
      const door =
        grade !== null &&
        column === Math.floor(frontColumns / 2) &&
        width >= 3.7 &&
        (campus || storefront || seed % 3 === 0);
      const h = Math.min(shopBay ? 2.6 : 2.1, groundHeight * 0.73);
      const y = panel.minY + (door ? grade + h / 2 + 0.1 : groundHeight * 0.48);
      const w = Math.min(door ? 1.42 : shopBay ? 2.65 : 1.18, groundBay * 0.82);
      if (
        w < 0.45 ||
        facadePoint(panel, u, y - h / 2).y < -0.05 ||
        !fits(panel, u, y, w + 0.18, h + 0.14) ||
        awayFromBounds(facadePoint(panel, u, y), bounds)
      )
        continue;
      const tile =
        door && campus
          ? 8
          : shopBay || door
            ? 7
            : windowTile(style, seed + column);
      if (!door && !shopBay) frameWindow(u, y, w, h, 0);
      quad(batch, panel, u, y, w, h, 0.092, paneTint, tile);
      stats.windows++;
      if (door) stats.entries++;
    }
    const y = panel.minY + groundHeight - 0.08;
    const w = width - 0.22;
    if (w > 2 && fits(panel, midU, y, w, 0.19))
      quad(batch, panel, midU, y, w, 0.19, 0.12, sill);
  }

  if (stats.windows > previousCount) {
    stats.fenestratedWalls++;
    const y = panel.maxY - 0.23;
    if (!modern && width > 3.2 && fits(panel, midU, y, width - 0.2, 0.24))
      quad(batch, panel, midU, y, width - 0.2, 0.17, 0.13, sill);
  }
}
