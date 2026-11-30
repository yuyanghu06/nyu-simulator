import * as THREE from "three";

function grain(x, y) {
  const hash = Math.imul(x ^ (y * 397), 0x5bd1e995);
  return ((hash ^ (hash >>> 16)) & 255) / 255;
}

export function masonryMaterial(brick) {
  const size = 128;
  const texels = new Uint8Array(size * size * 4);
  const rowHeight = brick ? 16 : 32;
  for (let y = 0; y < size; y++) {
    const row = Math.floor(y / rowHeight);
    const stagger = (x) => x + (row % 2) * 16;
    for (let x = 0; x < size; x++) {
      const sx = stagger(x);
      const mortar = y % rowHeight < 1 || sx % 32 < 1;
      const shade = mortar
        ? 225 + 6 * grain(Math.floor(sx / 8), row)
        : 232 + 21 * grain(Math.floor(sx / 32), row) + 2 * grain(x, y);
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
