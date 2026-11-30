export const CAMPUS_BOUNDS = { minX: -290, maxX: 330, minZ: -190, maxZ: 365 };

// Finish the nearby blocks with the same facade builder as the playable campus.
export const CAMPUS_FACADE_BOUNDS = { ...CAMPUS_BOUNDS, minZ: -385 };

function withinCampusWidth(x) {
  return x >= CAMPUS_BOUNDS.minX && x <= CAMPUS_BOUNDS.maxX;
}

export function isCampusPoint(x, z) {
  return (
    withinCampusWidth(x) && z >= CAMPUS_BOUNDS.minZ && z <= CAMPUS_BOUNDS.maxZ
  );
}

export function showsCampusPoint(x, z) {
  if (!withinCampusWidth(x)) return false;
  if (z >= CAMPUS_BOUNDS.minZ) return z <= CAMPUS_BOUNDS.maxZ;

  // The mapped avenue runs diagonally northeast from Washington Square Arch.
  const avenueCenterX = -0.555 * z - 8.5;
  return z >= -550 && Math.abs(x - avenueCenterX) <= 80;
}
