import * as THREE from "three";
import { quad } from "./facade-geometry.js";
import { windowTile } from "./window-art.js";

/** Fill the new street story with openings only where it meets a sidewalk. */
export function addLowerWindows(batch, relief, repair, style, wall) {
  const { fill: panel, drop, sidewalk } = repair;
  if (!sidewalk || drop < 2.45 || style.type === "church") return 0;
  const width = panel.maxU - panel.minU;
  if (width < 2.1) return 0;
  const bays = Math.max(1, Math.round(width / 2.55));
  const bay = width / bays;
  const w = Math.min(1.86, bay * 0.65);
  const h = Math.min(2.4, drop * 0.63);
  const y = (panel.minY + panel.maxY) / 2;
  const tone = wall.clone().lerp(new THREE.Color("#fff8ed"), 0.92);
  const trim = wall.clone().lerp(new THREE.Color(style.trim), 0.76);
  for (let column = 0; column < bays; column++) {
    const u = panel.minU + (column + 0.5) * bay;
    const tile = windowTile(style.type, style.seed + column * 13);
    quad(batch, panel, u, y, w, h, 0.092, tone, tile);
    relief.add(panel, style.type, trim, u, y, w, h);
  }
  return bays;
}
