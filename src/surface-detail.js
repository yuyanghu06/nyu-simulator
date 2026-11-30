import * as THREE from "three";

const size = 256;
const surfaceTextures = new Map();
export const sidewalkTextureRepeat = 4.8;
const surfaceStyles = {
  "mapped road surface": { kind: "asphalt", repeat: 4, shade: 0.68 },
  "mapped crossing surface": { kind: "asphalt", repeat: 4, shade: 0.33 },
  "mapped walk surface": { kind: "concrete", repeat: sidewalkTextureRepeat },
  "park paving": { kind: "pavers", repeat: 3.24 },
  "park lawn": { kind: "grass", repeat: 8.4 },
  "park garden": { kind: "soil", repeat: 3.3 },
};

function hash(x, y) {
  let n = Math.imul(x + 31, 1640531513) ^ Math.imul(y + 17, 1597334677);
  n = Math.imul(n ^ (n >>> 16), 73244475);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function lawnVariation(x, y, cells, seed) {
  const u = (x * cells) / size;
  const v = (y * cells) / size;
  const col = Math.floor(u);
  const row = Math.floor(v);
  const a = THREE.MathUtils.smoothstep(u - col, 0, 1);
  const b = THREE.MathUtils.smoothstep(v - row, 0, 1);
  const corner = (i, j) => hash((i % cells) + seed, j % cells);
  return THREE.MathUtils.lerp(
    THREE.MathUtils.lerp(corner(col, row), corner(col + 1, row), a),
    THREE.MathUtils.lerp(corner(col, row + 1), corner(col + 1, row + 1), a),
    b,
  );
}

function tileValue(kind, x, y) {
  const grain = hash(x, y);
  const broad = Math.sin(((x + y * 2) * Math.PI) / 128);
  if (kind === "bark") {
    const phase = (x * Math.PI) / 128;
    const bend = 0.25 * Math.sin((y * Math.PI) / 128 + phase * 2);
    const ridges =
      0.5 + 0.5 * Math.sin(phase * 15 + bend + Math.sin(phase * 6));
    return 218 + grain * 23 - 54 * ridges ** 7;
  }
  if (kind === "pavers") {
    const row = Math.floor(y / 16);
    const offsetX = (x + (row % 2) * 16) % size;
    const seam = Math.min(y % 16, offsetX % 32);
    if (seam === 0) return 155 + 14 * grain;
    return 206 + hash(row, Math.floor(offsetX / 32)) * 30 + grain * 18;
  }
  if (kind === "concrete") {
    const seam = x % 80 === 0 || y % 64 === 0;
    return seam ? 171 + grain * 17 : 223 + broad * 6 + grain * 25;
  }
  if (kind === "grass") {
    return (
      197 +
      lawnVariation(x, y, 4, 9) * 22 +
      lawnVariation(x, y, 17, 38) * 20 +
      grain * 16
    );
  }
  if (kind === "soil") return 159 + broad * 11 + grain * 74;
  return 205 + broad * 7 + grain * 42;
}

function makeTexture(kind) {
  const pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const index = (y * size + x) * 4;
      const value = Math.min(255, tileValue(kind, x, y));
      pixels[index] = value;
      pixels[index + 1] = value;
      pixels[index + 2] = value;
      pixels[index + 3] = 255;
    }
  const texture = new THREE.DataTexture(pixels, size, size);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

export function getSurfaceTexture(kind) {
  if (!surfaceTextures.has(kind)) surfaceTextures.set(kind, makeTexture(kind));
  return surfaceTextures.get(kind);
}

export function addSurfaceDetail(meshes) {
  const point = new THREE.Vector3();
  const angle = Math.PI * 0.182;
  const cosine = Math.cos(angle);
  const sine = Math.sin(angle);
  for (const mesh of meshes) {
    const style = surfaceStyles[mesh.name.replaceAll("_", " ").toLowerCase()];
    if (!style) continue;
    const positions = mesh.geometry.attributes.position;
    const uv = new Float32Array(positions.count * 2);
    for (let i = 0; i < positions.count; i++) {
      point.fromBufferAttribute(positions, i).applyMatrix4(mesh.matrixWorld);
      uv[2 * i] = (point.x * cosine + point.z * sine) / style.repeat;
      uv[2 * i + 1] = (-point.x * sine + point.z * cosine) / style.repeat;
    }
    mesh.geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    mesh.material = mesh.material.clone();
    mesh.material.map = getSurfaceTexture(style.kind);
    mesh.material.color.multiplyScalar(style.shade ?? 0.96);
    mesh.material.needsUpdate = true;
  }
}

export function addBarkDetail(campus) {
  const bark = makeTexture("bark");
  const materials = new Map();
  for (const name of ["washington-square-trees", "park-vegetation"]) {
    campus.getObjectByName(name).traverse((mesh) => {
      if (!mesh.isMesh || !mesh.visible) return;
      const isTrunk =
        name === "washington-square-trees" ||
        mesh.name === "Park_vegetation_trunk";
      if (!isTrunk) return;
      if (!mesh.geometry.attributes.uv) {
        const position = mesh.geometry.attributes.position;
        const uv = new Float32Array(position.count * 2);
        for (let i = 0; i < position.count; i++) {
          uv[2 * i] = (position.getX(i) + position.getZ(i) * 0.71) * 0.46;
          uv[2 * i + 1] = position.getY(i) * 0.36;
        }
        mesh.geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
      }
      if (!materials.has(mesh.material)) {
        const material = mesh.material.clone();
        material.map = bark;
        materials.set(mesh.material, material);
      }
      mesh.material = materials.get(mesh.material);
    });
  }
}
