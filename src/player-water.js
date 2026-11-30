import { FOUNTAIN_WATER_HEIGHT } from "./fountain-stone.js";

const rimHeight = FOUNTAIN_WATER_HEIGHT + 0.23;
const apronRadius = 11.68;
const waterRadius = 9.15;
const swimmerDepth = 0.23;

export function createFountainSwimming(center, basin) {
  let opened = false;
  const radius = (x, z) => Math.hypot(x - center[0], z - center[2]);
  return {
    reset() {
      opened = false;
    },
    update(position, grounded) {
      if (!center || !basin) return;
      const distance = radius(position.x, position.z);
      if (distance > apronRadius + 0.35) opened = false;
      else if (!grounded && position.y >= rimHeight + 0.005) opened = true;
    },
    get ignorePolygon() {
      return opened ? basin : undefined;
    },
    surface(x, z) {
      if (!opened) return null;
      const distance = radius(x, z);
      if (distance <= waterRadius) return swimmerDepth;
      if (distance <= 10.25) return rimHeight;
      if (distance <= 10.5) return FOUNTAIN_WATER_HEIGHT - 0.125;
      if (distance <= 10.94) return FOUNTAIN_WATER_HEIGHT - 0.38;
      if (distance <= apronRadius) return FOUNTAIN_WATER_HEIGHT - 0.52;
      return null;
    },
    isSwimming(position) {
      return (
        opened &&
        radius(position.x, position.z) <= waterRadius &&
        position.y <= 0.95
      );
    },
    hitsNozzle(x, z, y) {
      return opened && y < FOUNTAIN_WATER_HEIGHT + 0.17 && radius(x, z) < 1.48;
    },
  };
}
