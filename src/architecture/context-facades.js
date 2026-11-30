import * as THREE from "three";
import { collectWallPanels, facadePoint } from "./wall-panels.js";

const trimLight = new THREE.Color("#e6dac7");
const atlasTiles = 16;
const atlasTileSize = 64;

let materials;

function grain(x, y) {
  const hash = Math.imul(x ^ (y * 397), 0x5bd1e995);
  return ((hash ^ (hash >>> 16)) & 255) / 255;
}

function masonryMaterial(brick) {
  const size = 128;
  const texels = new Uint8Array(size * size * 4);
  const rowHeight = brick ? 16 : 32;
  for (let y = 0; y < size; y++) {
    const row = Math.floor(y / rowHeight);
    const stagger = (x) => x + (row % 2) * 16;
    for (let x = 0; x < size; x++) {
      const sx = stagger(x);
      const mortar = y % rowHeight < 2 || sx % 32 < 2;
      const shade = mortar
        ? 203 + 16 * grain(x, y)
        : 238 + 10 * grain(Math.floor(sx / 32), row) + 7 * grain(x, y);
      const i = (y * size + x) * 4;
      texels[i] = texels[i + 1] = texels[i + 2] = shade;
      texels[i + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(texels, size, size);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return new THREE.MeshStandardMaterial({
    color: "#ffffff",
    vertexColors: true,
    map: texture,
    roughness: 0.95,
  });
}

// Point-light reflections, sash bars and masonry sills are packed into one
// generated texture. One quad per pane keeps the whole neighborhood lightweight.
function glazingMaterial() {
  const size = atlasTileSize;
  const width = size * atlasTiles;
  const pixels = new Uint8Array(width * size * 4);
  const light = [179, 167, 143];
  const metal = [75, 73, 68];
  const charcoal = [37, 41, 41];
  const panes = [
    [50, 64, 70],
    [62, 76, 80],
    [65, 70, 68],
  ];
  for (let y = 0; y < size; y++) {
    for (let tile = 0; tile < atlasTiles; tile++) {
      const modern = tile >= 4 && tile <= 6;
      const shop = tile === 7 || tile === 8;
      const campus = tile === 8 || tile === 9 || tile === 10;
      const rowhouse = tile === 11 || tile === 12;
      const arched = tile >= 13;
      const bottom = modern ? 5 : shop ? 4 : 7;
      const top = modern ? 58 : 56;
      for (let x = 0; x < size; x++) {
        const index = (y * width + tile * size + x) * 4;
        if (!tile) {
          pixels.fill(255, index, index + 4);
          continue;
        }
        if (arched) {
          archTexel(pixels, index, x, y, tile);
          continue;
        }
        const frame = modern || shop ? 4 : rowhouse ? 8 : 7;
        const sill = !modern && !shop && (y < bottom || y > top);
        const edge = x < frame || x >= size - frame || y < bottom || y > top;
        const rail =
          ((modern || campus) && (x === 30 || x === 31)) ||
          (shop && x > 28 && x < 35) ||
          (rowhouse && x >= 31 && x <= 33) ||
          (y >= (shop ? 45 : modern ? 43 : 31) &&
            y <= (shop ? 47 : modern ? 44 : 33));
        const reflection =
          5 +
          Math.max(0, 7 - Math.abs(x - y * 0.46 - 13)) * 1.9 +
          (y / size) * 12;
        const tone =
          tile === 8 ? [66, 68, 61] : panes[(tile - 1) % panes.length];
        const color = sill
          ? campus
            ? [209, 194, 165]
            : rowhouse
              ? [208, 188, 164]
              : light
          : edge
            ? campus && !shop
              ? [158, 146, 123]
              : modern || shop
                ? charcoal
                : metal
            : rail
              ? metal
              : tone.map((value) => value + reflection);
        pixels[index] = color[0];
        pixels[index + 1] = color[1];
        pixels[index + 2] = color[2];
        pixels[index + 3] = 255;
      }
    }
  }

  const texture = new THREE.DataTexture(pixels, width, size);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return new THREE.MeshStandardMaterial({
    color: "#ffffff",
    vertexColors: true,
    map: texture,
    roughness: 0.73,
    alphaTest: 0.5,
  });
}

function archTexel(pixels, index, x, y, tile) {
  const dx = x - 31.5;
  const dy = Math.max(0, y - 39);
  const rim = Math.hypot(dx * 0.85, dy);
  if (rim > 22.5 || y < 2) return;
  const leading = x % 10 === 1 || (y + Math.floor(x / 10) * 3) % 12 < 2;
  const tileHue = (Math.floor(x / 10) + Math.floor(y / 12) + tile) % 4;
  const stained = [
    [69, 105, 111],
    [109, 100, 63],
    [99, 71, 81],
    [65, 77, 109],
  ];
  const color =
    rim > 17.8 || y < 6
      ? [185, 164, 134]
      : leading
        ? [61, 53, 48]
        : tile === 15
          ? [82, 65, 53]
          : stained[tileHue];
  pixels[index] = color[0];
  pixels[index + 1] = color[1];
  pixels[index + 2] = color[2];
  pixels[index + 3] = 255;
}

function geometryBatch() {
  return { p: [], n: [], c: [], index: [], uv: [] };
}

function writeVertex(batch, point, normal, color) {
  batch.p.push(point.x, point.y, point.z);
  batch.n.push(normal.x, normal.y, normal.z);
  batch.c.push(color.r, color.g, color.b);
}

function addMesh(group, batch, material, name) {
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

function cladPanel(batches, panel, wall, style) {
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

function quad(batch, panel, u, y, width, height, depth, color, tile = 0) {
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
      (tile + (dx < 0 ? side : 1 - side)) / atlasTiles,
      dy < 0 ? side : 1 - side,
    );
  }
  batch.index.push(first, first + 1, first + 2, first, first + 2, first + 3);
}

function fits(panel, u, y, width, height) {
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

function awayFromBounds(point, bounds) {
  return (
    bounds &&
    (point.x < bounds.minX ||
      point.x > bounds.maxX ||
      point.z < bounds.minZ ||
      point.z > bounds.maxZ)
  );
}

// A short sweep reaches sidewalks past small setbacks and rejects upper floors.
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

function fitChurch(batch, panel, wall, bounds, stats, sampleGround) {
  const width = panel.maxU - panel.minU;
  const height = panel.maxY - panel.minY;
  const count = Math.max(1, Math.round((width - 0.95) / 4.0));
  const bay = (width - 0.9) / count;
  const sill = Math.max(1.55, height * 0.12);
  const naveHeight = Math.min(12.8, (height - sill) * 0.71);
  const tint = new THREE.Color("#ffffff").lerp(wall, 0.12);
  const doorway = width >= 7 && height >= 7;
  const previous = stats.windows;
  for (let column = 0; column < count; column++) {
    const u = panel.minU + 0.45 + (column + 0.5) * bay;
    const grade =
      doorway && column === Math.floor(count / 2)
        ? pedestrianGrade(panel, u, sampleGround)
        : null;
    const entry = grade !== null;
    const w = Math.min(entry ? 2.4 : 2.9, bay * 0.77);
    const h = entry ? Math.min(4.4, height * 0.63) : naveHeight;
    const y = panel.minY + (entry ? grade + 0.06 : sill) + h / 2;
    const point = facadePoint(panel, u, y);
    if (w < 0.61 || h < 2.2 || point.y - h / 2 < -0.05) continue;
    if (awayFromBounds(point, bounds) || !fits(panel, u, y, w, h)) continue;
    const tile = entry ? 15 : 13 + (column % 2);
    quad(batch, panel, u, y, w, h, 0.107, tint, tile);
    if (entry) stats.entries++;
    stats.windows++;
  }
  if (stats.windows > previous) stats.fenestratedWalls++;
}

function fitFacade(batch, panel, wall, style, bounds, stats, sampleGround) {
  const width = panel.maxU - panel.minU;
  const height = panel.maxY - panel.minY;
  if (width < 1.15 || height < 3.7) return;
  if (style === "church") {
    fitChurch(batch, panel, wall, bounds, stats, sampleGround);
    return;
  }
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
      const tile = campus
        ? 9 + (variation % 2)
        : rowhouse
          ? 11 + (variation % 2)
          : (modern ? 4 : 1) + (variation % 3);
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
      const tile = campus
        ? door
          ? 8
          : 9 + ((seed + column) % 2)
        : shopBay || door
          ? 7
          : rowhouse
            ? 11 + ((seed + column) % 2)
            : (modern ? 4 : 1) + ((seed + column) % 3);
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

/** Build world-space details above the tile's retained, mapped vertical walls. */
export function buildContextFacades(
  tileRoot,
  { bounds, styleAt, sampleGround },
) {
  const root = new THREE.Group();
  root.name = "Context masonry and windows";
  const stats = { surfaces: 0, fenestratedWalls: 0, windows: 0, entries: 0 };
  const profileIds = new Set();
  const batches = {
    brick: geometryBatch(),
    stone: geometryBatch(),
    detail: geometryBatch(),
  };
  materials ??= {
    brick: masonryMaterial(true),
    stone: masonryMaterial(false),
    detail: glazingMaterial(),
  };

  for (const panel of collectWallPanels(tileRoot)) {
    const center = facadePoint(
      panel,
      (panel.minU + panel.maxU) / 2,
      (panel.minY + panel.maxY) / 2,
    );
    const profile = styleAt?.(center.x, center.y, center.z);
    if (profile?.bin) profileIds.add(profile.bin);
    const style = profile?.type ?? "masonry";
    const wall = profile?.wall ? new THREE.Color(profile.wall) : panel.tint;
    stats.surfaces++;
    cladPanel(batches, panel, wall, style);
    fitFacade(batches.detail, panel, wall, style, bounds, stats, sampleGround);
  }

  addMesh(root, batches.brick, materials.brick, "Running bond brick");
  addMesh(root, batches.stone, materials.stone, "Stone and masonry walls");
  addMesh(
    root,
    batches.detail,
    materials.detail,
    "Windows, entries and cornices",
  );
  root.userData.facades = stats;
  root.userData.facadeProfileIds = [...profileIds].sort();
  return root;
}
