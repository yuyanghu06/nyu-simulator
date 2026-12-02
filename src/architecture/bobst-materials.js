import * as THREE from "three";
import { createTrimBatch } from "./nyu-trim.js";

function noise(x, y) {
  let seed = Math.imul(x + 43, 1597334677) ^ Math.imul(y + 17, 3812015801);
  seed = Math.imul(seed ^ (seed >>> 16), 2246822519);
  return ((seed ^ (seed >>> 13)) >>> 0) / 4294967296;
}

function texture(width, height, pixel, { color = true } = {}) {
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) data.set(pixel(x, y), (y * width + x) * 4);
  const result = new THREE.DataTexture(data, width, height);
  if (color) result.colorSpace = THREE.SRGBColorSpace;
  result.wrapS = result.wrapT = THREE.RepeatWrapping;
  result.magFilter = THREE.LinearFilter;
  result.minFilter = THREE.LinearMipmapLinearFilter;
  result.generateMipmaps = true;
  result.anisotropy = 4;
  result.needsUpdate = true;
  return result;
}

export function bobstSurface(color, options) {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.46,
    roughness: 0.86,
    fog: false,
    ...options,
  });
}

export function bobstFloorMaterials() {
  const carpet = texture(128, 128, (x, y) => {
    const seam = x === 0 || y === 0;
    const thread = Math.floor(190 + noise(x, y) * 59 + ((x + y) % 2) * 6);
    const gray = seam ? 198 + noise(x, y) * 20 : thread;
    return [gray, gray, gray, 255];
  });
  const terrazzo = texture(128, 128, (x, y) => {
    const joint = x < 2 || y < 2;
    const cloud = 5 * Math.sin(y / 9 + x / 15);
    const scale = noise(x, y);
    const grain = scale < 0.1 ? 168 : 214 + 29 * scale + cloud;
    return joint ? [132, 124, 112, 255] : [grain, grain, grain, 255];
  });
  return [
    bobstSurface("#a48f76", {
      map: terrazzo,
      emissiveMap: terrazzo,
      roughness: 0.48,
    }),
    bobstSurface("#364f68", {
      map: carpet,
      emissiveMap: carpet,
      emissiveIntensity: 0.62,
    }),
    bobstSurface("#a28f73", { roughness: 0.48 }),
  ];
}

export function bobstScreenMaterial() {
  // Fine bronze rods and square openings sit in front of the real galleries.
  // Keeping holes cut out of the material lets the lamps appear at their depth.
  const pattern = texture(256, 120, (x, y) => {
    const column = x >> 2;
    const row = Math.floor(y / 3);
    const bar = (x & 3) === 0;
    const stripe = (x & 3) === 1 && noise(column, 1) > 0.73;
    const cluster = noise(Math.floor(column / 3), Math.floor(row / 4));
    const cutoff = 0.31 + 0.23 * cluster;
    const blank =
      !bar && !stripe && (noise(column, row) < cutoff || (x & 3) === 3);
    const bottom = y < 15;
    const light = bar ? 0.6 : 0.79 + noise(column + 47, row) * 0.42;
    const tint = bottom ? [132, 111, 86] : [168, 144, 110];
    return tint
      .map((v) => v * light)
      .concat(blank || (bottom && !bar) ? 0 : 255);
  });
  return new THREE.MeshBasicMaterial({
    map: pattern,
    side: THREE.DoubleSide,
    alphaTest: 0.42,
    fog: false,
  });
}

export function bobstSkylightMaterial() {
  const glass = texture(160, 160, (x, y) => {
    const bands = Math.sin(x / 17 + Math.sin(y / 32) * 2) * 11;
    const haze = Math.cos(y / 23 + x / 51) * 8 + Math.sin(y / 7) * 3;
    const pane = noise(Math.floor(x / 10), Math.floor(y / 10)) * 14;
    return [
      185 + bands + haze + pane,
      199 + bands + haze + pane,
      225 + haze + pane,
      255,
    ];
  });
  return new THREE.MeshBasicMaterial({
    map: glass,
    color: "#eff5ff",
    side: THREE.DoubleSide,
    fog: false,
    toneMapped: false,
  });
}

export function bobstShadowMaterial() {
  const image = texture(
    64,
    64,
    (x, y) => {
      const r = Math.hypot((x - 31.5) / 31.5, (y - 31.5) / 31.5);
      const value = Math.round(255 * Math.max(0, 1 - r * r) ** 2.2);
      return [value, value, value, 255];
    },
    { color: false },
  );
  return new THREE.MeshBasicMaterial({
    color: "#132238",
    alphaMap: image,
    transparent: true,
    opacity: 0.6,
    depthWrite: false,
    fog: false,
  });
}

export function bobstColoredSurface(options) {
  const material = new THREE.MeshStandardMaterial({ fog: false, ...options });
  // Treat the painted and upholstered surfaces as indirectly lit by the interior
  // fixtures. No light has to leak into the surrounding campus map.
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <emissivemap_fragment>",
      "#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * 0.52;",
    );
  };
  return material;
}

export function bobstBatch(name, { glow = false } = {}) {
  const batch = createTrimBatch(name);
  return {
    box: batch.box,
    addTo(root) {
      const mesh = batch.mesh();
      if (!mesh) return;
      mesh.material.dispose();
      if (glow) {
        mesh.material = new THREE.MeshBasicMaterial({
          vertexColors: true,
          toneMapped: false,
          fog: false,
        });
      } else {
        mesh.material = bobstColoredSurface({
          vertexColors: true,
          roughness: 0.76,
        });
      }
      root.add(mesh);
    },
  };
}
