import * as THREE from "three";

// A small foot shadow follows the moving avatar over the baked sun shadows.
export function createPlayerShadow(collision) {
  const size = 32;
  const pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const radius = Math.hypot((x + 0.5) / 16 - 1, (y + 0.5) / 16 - 1);
      const index = (y * size + x) * 4;
      pixels[index + 3] = 100 * Math.max(0, 1 - radius) ** 1.7;
    }
  const texture = new THREE.DataTexture(pixels, size, size);
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.0, 1.4),
    new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.visible = false;
  return {
    root: shadow,
    update(player, playing) {
      shadow.visible = playing && player.avatar.visible;
      if (!shadow.visible) return;
      const { x, y, z } = player.position;
      const floor = collision.groundHeight(x, z);
      shadow.position.set(x, floor + 0.026, z);
      shadow.material.opacity = Math.max(0.22, 1 - (y - floor) * 0.46);
    },
  };
}
