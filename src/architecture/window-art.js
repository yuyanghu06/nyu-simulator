// Window tiles share one texture so the whole city can have varied glazing.
// Keep the older door/arch tile indices for the existing entrance geometry.
export function windowTile(style, variation) {
  const group =
    style === "modern" || style === "tower" ? 1 : style === "campus" ? 2 : 0;
  return 32 + group * 8 + (variation % 8);
}

const glassColors = [
  [37, 56, 70],
  [44, 67, 83],
  [56, 72, 73],
  [43, 57, 77],
];

export function paintedPane(x, y, variant, base) {
  const slope = variant % 2 === 0 ? 0.32 : -0.24;
  const projectedHeight = y + (x - 32) * slope;
  const horizon = 22 + (variant % 4) * 4;
  const sky = Math.min(1, Math.max(0, (projectedHeight - horizon) / 15));
  const reflectedRoof =
    projectedHeight > horizon - 2 && projectedHeight < horizon + 5;
  const [r, g, b] = base;
  if (reflectedRoof) return [r + 10, g + 11, b + 13];
  return [r + 37 * sky, g + 41 * sky, b + 45 * sky];
}

export function windowTexel(x, y, tile) {
  const family = Math.floor((tile - 32) / 8);
  const variant = (tile - 32) % 8;
  const metal = family === 1;
  const trim = family === 2 ? [168, 151, 127] : [183, 166, 139];
  const frame = metal
    ? [68, 82, 85]
    : family === 2
      ? [127, 112, 91]
      : [154, 142, 121];
  const border = metal ? 4 : 6;
  if (x < border || x >= 64 - border || y < border || y >= 64 - border) {
    if (metal)
      return { rgb: y === 3 || x === 3 ? [92, 105, 105] : [54, 63, 65] };
    const shade = y < 3 || y > 61 ? 1.13 : y < 5 || y > 58 ? 0.78 : 0.61;
    return { rgb: trim.map((value) => value * shade) };
  }
  const meetingRail = metal ? 43 : family === 2 ? 35 : 30;
  if (
    Math.abs(y - meetingRail) < 2 ||
    (variant % 3 !== 2 && Math.abs(x - 31) < 2)
  )
    return { rgb: frame };
  if (x === border || y === border || x === 63 - border || y === 63 - border)
    return { rgb: [30, 36, 38] };
  if (variant === 2 && y > (metal ? 30 : 35))
    return { rgb: y % 4 === 0 ? [126, 122, 109] : [159, 152, 132] };
  if (variant === 4 && (x < 13 || x > 49))
    return { rgb: [145 + (x % 4) * 6, 132 + (x % 4) * 5, 110 + (x % 4) * 3] };
  if (variant === 6 && y > meetingRail)
    return { rgb: [102 + y * 0.7, 82 + y * 0.5, 60 + y * 0.3], open: true };
  return {
    rgb: paintedPane(x, y, variant, glassColors[variant % glassColors.length]),
    open: true,
  };
}
