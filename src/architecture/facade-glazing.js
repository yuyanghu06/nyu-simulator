import * as THREE from "three";

const dayTiles = 16;
export const atlasTiles = dayTiles * 2;
export const atlasTileSize = 64;

export function windowAtlasTile(tile, { x, y, z }) {
  let hash =
    Math.imul(Math.round(x * 16), 73856093) ^
    Math.imul(Math.round(y * 16), 19349663) ^
    Math.imul(Math.round(z * 16), 83492791);
  hash = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b);
  const group = (hash >>> 0) % 100;
  const occupied = tile === 7 || tile === 8 ? 72 : 42;
  return group < occupied ? tile + dayTiles : tile;
}

function atlasTexture(pixels, width, size) {
  const texture = new THREE.DataTexture(pixels, width, size);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

function emitTexel(pixels, index, color, y) {
  // The warmer upper part of each pane reads like an interior ceiling fixture.
  const brightness = 0.77 + 0.23 * (y / atlasTileSize);
  for (let i = 0; i < 3; i++) pixels[index + i] = color[i] * brightness;
  pixels[index + 3] = 255;
}

// Point-light reflections, sash bars and masonry sills are packed into one
// generated texture. One quad per pane keeps the whole neighborhood lightweight.
export function glazingMaterial() {
  const size = atlasTileSize;
  const width = size * atlasTiles;
  const pixels = new Uint8Array(width * size * 4);
  const emission = new Uint8Array(pixels.length);
  const litOffset = dayTiles * size * 4;
  const lampColors = [
    [255, 207, 133],
    [252, 224, 181],
    [240, 231, 208],
    [255, 182, 86],
  ];
  const light = [179, 167, 143];
  const metal = [75, 73, 68];
  const charcoal = [37, 41, 41];
  const panes = [
    [50, 64, 70],
    [62, 76, 80],
    [65, 70, 68],
  ];
  for (let y = 0; y < size; y++) {
    for (let tile = 0; tile < dayTiles; tile++) {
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
          if (archTexel(pixels, index, x, y, tile))
            emitTexel(emission, index + litOffset, lampColors[tile % 4], y);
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
        if (!sill && !edge && !rail)
          emitTexel(emission, index + litOffset, lampColors[tile % 4], y);
      }
    }
    const row = y * width * 4;
    pixels.copyWithin(row + litOffset, row, row + litOffset);
  }
  return new THREE.MeshStandardMaterial({
    color: "#ffffff",
    vertexColors: true,
    map: atlasTexture(pixels, width, size),
    emissive: "#ffffff",
    emissiveMap: atlasTexture(emission, width, size),
    emissiveIntensity: 0,
    roughness: 0.73,
    alphaTest: 0.5,
    userData: { nightEmission: 1.7 },
  });
}

function archTexel(pixels, index, x, y, tile) {
  const dx = x - 31.5;
  const dy = Math.max(0, y - 39);
  const rim = Math.hypot(dx * 0.85, dy);
  if (rim > 22.5 || y < 2) return false;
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
  return rim <= 17.8 && y >= 6 && !leading;
}
