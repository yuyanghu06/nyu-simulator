// These are illustrative exterior details, not surveyed reconstructions.
// Keep the mapped masonry colors; individuality comes from joinery and shape.
export const townhouseDetails = {
  1066883: { bays: 3, trim: "#c4b49b", door: "#263e38", cornice: 0, entry: 0 },
  1085663: { bays: 3, trim: "#cbb995", door: "#422d25", cornice: 1, entry: 2 },
  1080107: { bays: 3, trim: "#b9a58c", door: "#23313b", cornice: 2, entry: 0 },
  1008842: { bays: 3, trim: "#d1c4a7", door: "#342b25", cornice: 1, entry: 2 },
  1080109: { bays: 3, trim: "#b9ae96", door: "#3b493a", cornice: 0, entry: 0 },
  1008843: { bays: 3, trim: "#d0bea4", door: "#292b2a", cornice: 2, entry: 2 },
  1078085: { bays: 3, trim: "#c4b294", door: "#343929", cornice: 1, entry: 0 },
  1008851: { bays: 3, trim: "#b4a18b", door: "#4f2823", cornice: 2, entry: 0 },
  1008852: { bays: 2, trim: "#ccb99b", door: "#253d37", cornice: 0, entry: 1 },
  1008853: { bays: 3, trim: "#c4ac8c", door: "#3f3027", cornice: 1, entry: 2 },
  1077886: { bays: 3, trim: "#cdbb9f", door: "#283440", cornice: 2, entry: 0 },
  1008854: { bays: 3, trim: "#bfa98c", door: "#3b4430", cornice: 0, entry: 2 },
  1008855: { bays: 4, trim: "#ccbea6", door: "#4b3025", cornice: 1, entry: 3 },
};

function hash(text) {
  let result = 2166136261;
  for (const character of text)
    result = Math.imul(result ^ character.charCodeAt(0), 16777619);
  return result >>> 0;
}

export function neighborhoodStyle(panel, profile) {
  const width = panel.maxU - panel.minU;
  const height = panel.maxY - panel.minY;
  const center = panel.origin
    .clone()
    .addScaledVector(panel.axis, (panel.minU + panel.maxU) / 2);
  const id =
    profile?.bin ?? `wall-${center.x.toFixed(1)}-${center.z.toFixed(1)}`;
  const seed = hash(id);
  const type =
    profile?.type ??
    (height < 17 && width < 14
      ? "rowhouse"
      : height > 42 && panel.tint.r / Math.max(panel.tint.g, 0.001) < 1.2
        ? "modern"
        : "masonry");
  const explicit = townhouseDetails[id];
  const modern = type === "modern";
  return {
    id,
    seed,
    type,
    enabled: !profile?.campus || type === "rowhouse",
    bays: explicit?.bays,
    trim:
      explicit?.trim ?? ["#b4a28a", "#c6bda9", "#baa68c", "#d2c9b5"][seed % 4],
    door:
      explicit?.door ?? ["#30443e", "#44312b", "#29373e", "#4b372d"][seed % 4],
    cornice: explicit?.cornice ?? seed % 3,
    entry: explicit?.entry,
    shop: !profile?.campus && type === "masonry" && seed % 3 !== 0,
    fireEscape:
      !profile?.campus &&
      type === "masonry" &&
      height > 13 &&
      height < 40 &&
      width > 7 &&
      seed % 3 === 0,
    modern,
    rowhouse: type === "rowhouse",
  };
}
