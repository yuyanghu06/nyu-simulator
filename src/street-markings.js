import * as THREE from "three";
import crossings from "./data/crossings.json" with { type: "json" };

export function createStreetMarkings(sampleGround) {
  const positions = [];
  // Each saved line is the direction people cross. Individual stripes extend
  // across that line, while the series runs from curb to curb.
  for (const line of crossings) {
    const start = new THREE.Vector2(...line[0]);
    const span = new THREE.Vector2(...line.at(-1)).sub(start);
    const length = span.length();
    const along = span.normalize();
    const across = new THREE.Vector2(-along.y, along.x);
    for (let d = 0.8; d < length - 0.65; d += 0.89) {
      const center = start.clone().addScaledVector(along, d);
      const sample = sampleGround(center.x, center.y);
      if (!sample || !/road|crossing/.test(sample.name.toLowerCase())) continue;
      const corners = [
        [-0.23, -1.45],
        [0.23, -1.45],
        [0.23, 1.45],
        [-0.23, 1.45],
      ].map(([u, v]) => {
        const point = center
          .clone()
          .addScaledVector(along, u)
          .addScaledVector(across, v);
        return [point.x, point.y];
      });
      const heights = corners.map(([x, z]) => sampleGround(x, z));
      if (heights.some((hit) => !hit || Math.abs(hit.y - sample.y) > 0.08))
        continue;
      for (const i of [0, 2, 1, 0, 3, 2]) {
        const [x, z] = corners[i];
        positions.push(x, heights[i].y + 0.012, z);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  geometry.computeVertexNormals();
  const paint = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({ color: "#e9e4d5", roughness: 0.95 }),
  );
  paint.name = "Mapped zebra paint";
  paint.receiveShadow = true;
  return paint;
}
