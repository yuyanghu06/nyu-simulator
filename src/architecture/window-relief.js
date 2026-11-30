import * as THREE from "three";
import { facadePoint } from "./wall-panels.js";
import { geometryBatch, addMesh, fits } from "./facade-geometry.js";

const colors = new Map();
function color(value) {
  if (!colors.has(value)) colors.set(value, new THREE.Color(value));
  return colors.get(value);
}

const corners = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
];
const material = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.82,
});

export function createWindowRelief() {
  const batch = geometryBatch();
  let count = 0;

  function add(panel, style, trim, u, y, w, h) {
    const modern = style === "modern" || style === "tower";
    const outer = modern ? 0.075 : 0.14;
    if (!fits(panel, u, y, w + outer * 2, h + outer * 2 + 0.04)) return;
    const at = (a, b, depth, center = y) =>
      corners.map(([x, z]) =>
        facadePoint(
          panel,
          u + x * (w / 2 + a),
          center + z * (h / 2 + b),
          depth,
        ),
      );
    const edge = at(outer, outer, 0.033);
    const rim = at(outer * 0.69, outer * 0.68, modern ? 0.19 : 0.25);
    const rebate = at(-0.04, -0.04, 0.099);
    const paint = modern
      ? color(style === "tower" ? "#807d70" : "#53616a")
      : trim;

    function face(a, b, c, d, tint) {
      const n = b.clone().sub(a).cross(d.clone().sub(a)).normalize();
      const start = batch.p.length / 3;
      for (const p of [a, b, c, d]) {
        batch.p.push(p.x, p.y, p.z);
        batch.n.push(n.x, n.y, n.z);
        batch.c.push(tint.r, tint.g, tint.b);
      }
      batch.index.push(
        start,
        start + 1,
        start + 2,
        start,
        start + 2,
        start + 3,
      );
    }
    const shadow = paint.clone().multiplyScalar(modern ? 0.6 : 0.7);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      face(edge[i], edge[j], rim[j], rim[i], paint);
      face(rim[i], rim[j], rebate[j], rebate[i], shadow);
    }
    if (!modern) {
      const sillY = y - h / 2 - 0.095;
      const sillLeft = u - w / 2 - outer;
      const sillRight = u + w / 2 + outer;
      const point = (x, dy, depth) => facadePoint(panel, x, sillY + dy, depth);
      face(
        point(sillLeft, 0, 0.29),
        point(sillRight, 0, 0.29),
        point(sillRight, 0.06, 0.29),
        point(sillLeft, 0.06, 0.29),
        paint,
      );
      face(
        point(sillLeft, 0.06, 0.29),
        point(sillRight, 0.06, 0.29),
        point(sillRight, 0.06, 0.05),
        point(sillLeft, 0.06, 0.05),
        paint,
      );
    }
    count++;
  }

  return {
    add,
    get count() {
      return count;
    },
    attach(root) {
      addMesh(
        root,
        batch,
        material,
        "Beveled apartment, tower and campus windows",
      );
    },
  };
}
