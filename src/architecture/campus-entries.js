import * as THREE from "three";
import { collectWallPanels, facadePoint } from "./wall-panels.js";

// The BINs come from NYC's address directory. These modest in-world plaques
// identify campus buildings from the sidewalk; their lettering is original.
const campuses = {
  1008716: ["Vanderbilt Hall", -154, 4],
  1008808: ["Pless Hall", 94, 108],
  1076069: ["Goddard Hall", 78, 136],
  1008823: ["Brown Building", 172, 108],
  1080105: ["Weinstein Hall", 184, -10],
  1082205: ["King Juan Carlos I Center", -120, 40],
};

function closestDoor(panels, styleAt, sampleGround, entries) {
  for (const panel of panels) {
    const width = panel.maxU - panel.minU;
    if (width < 5 || panel.maxY - panel.minY < 4) continue;
    const middle = (panel.minU + panel.maxU) / 2;
    const point = facadePoint(panel, middle, panel.minY + 2.45);
    const profile = styleAt(point.x, point.y, point.z);
    const entry = campuses[profile?.bin];
    if (!entry) continue;
    const [name, x, z] = entry;
    const surface = [0.8, 1.4, 2.1, 3.2]
      .map((distance) => {
        const sidewalk = point.clone().addScaledVector(panel.normal, distance);
        return sampleGround(sidewalk.x, sidewalk.z);
      })
      .find((hit) => hit && /walk|paving/.test(hit.name.toLowerCase()));
    if (!surface) continue;
    const bottom = facadePoint(panel, middle, panel.minY).y;
    const y = panel.minY + Math.max(1.0, surface.y - bottom + 2.65);
    if (bottom - surface.y > 1.65 || !panel.contains(middle, y + 0.16))
      continue;
    const facing =
      (x - point.x) * panel.normal.x + (z - point.z) * panel.normal.z;
    const score = Math.hypot(x - point.x, z - point.z) + (facing > 0 ? 0 : 8);
    if (entries.has(profile.bin) && score >= entries.get(profile.bin).score)
      continue;
    entries.set(profile.bin, { name, score, panel, middle, y });
  }
}

export function buildCampusEntries(tiles, sampleGround) {
  const entries = new Map();
  for (const { root, styleAt } of tiles)
    closestDoor(collectWallPanels(root), styleAt, sampleGround, entries);
  const marks = [...entries.values()];
  const root = new THREE.Group();
  root.userData.identified = marks.map(({ name }) => name);
  if (!marks.length) return root;

  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 96 * marks.length;
  const ctx = canvas.getContext("2d");
  const p = [];
  const uv = [];
  const indices = [];
  marks.forEach(({ name, panel, middle, y }, i) => {
    const top = 96 * i;
    ctx.fillStyle = "#4a246b";
    ctx.fillRect(0, top, 512, 96);
    ctx.strokeStyle = "#efe6d5";
    ctx.lineWidth = 2;
    ctx.strokeRect(6, top + 6, 500, 84);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "600 39px Georgia";
    ctx.fillStyle = "#f7eee2";
    ctx.fillText(name, 256, top + 48, 465);

    const u = middle - 0.75;
    const width = Math.min(1.65, name.length * 0.085);
    for (const [dx, dy] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ]) {
      p.push(
        ...facadePoint(panel, u + dx * width, y + dy * 0.31, 0.145).toArray(),
      );
      uv.push(dx, 1 - (top + (1 - dy) * 94 + 1) / canvas.height);
    }
    const n = i * 4;
    indices.push(n, n + 1, n + 2, n, n + 2, n + 3);
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  root.add(
    new THREE.Mesh(
      geometry,
      new THREE.MeshStandardMaterial({ map: texture, roughness: 0.75 }),
    ),
  );
  return root;
}
