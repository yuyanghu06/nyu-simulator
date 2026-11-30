import * as THREE from "three";
import mapData from "./data/map.json" with { type: "json" };

const paving = new Set(["mapped walk surface", "park paving"]);
const surfaceName = (surface) =>
  surface?.name?.toLowerCase().replaceAll("_", " ");
const height = 0.7;

function inPark(x, z) {
  const polygon = mapData.parkOutline;
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [ax, az] = polygon[j];
    const [bx, bz] = polygon[i];
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax)
      inside = !inside;
  }
  return inside;
}

// Paving overlays the large lawn underlay. Its exterior edges, checked against
// the highest visible surface on each side, reveal the actual path/lawn border.
function pavingEdges(meshes) {
  const edges = new Map();
  const vertexKey = (p) => p.map((v) => Math.round(v * 1000)).join(":");
  const point = new THREE.Vector3();
  for (const mesh of meshes) {
    if (!paving.has(surfaceName(mesh))) continue;
    const geometry = mesh.geometry;
    const positions = geometry.attributes.position;
    const normals = geometry.attributes.normal;
    const index = geometry.index;
    const count = index?.count ?? positions.count;
    for (let i = 0; i < count; i += 3) {
      const ids = [0, 1, 2].map((k) => index?.getX(i + k) ?? i + k);
      if (normals && normals.getY(ids[0]) < 0.9) continue;
      const vertices = ids.map((id) =>
        point
          .fromBufferAttribute(positions, id)
          .applyMatrix4(mesh.matrixWorld)
          .toArray(),
      );
      if (
        Math.max(...vertices.map((p) => p[1])) -
          Math.min(...vertices.map((p) => p[1])) >
        0.005
      )
        continue;
      if (!vertices.some(([x, , z]) => inPark(x, z))) continue;
      const keys = vertices.map(vertexKey);
      for (let j = 0; j < 3; j++) {
        const k = (j + 1) % 3;
        const key =
          keys[j] < keys[k] ? `${keys[j]}/${keys[k]}` : `${keys[k]}/${keys[j]}`;
        const previous = edges.get(key);
        if (previous) previous.count++;
        else edges.set(key, { a: vertices[j], b: vertices[k], count: 1 });
      }
    }
  }
  return [...edges.values()].filter((edge) => edge.count === 1);
}

export function createParkFences(world) {
  const root = new THREE.Group();
  root.name = "Washington Square lawn-edge fences";
  const sample = world.collision.sampleGround;
  const segments = [];
  const seen = new Set();
  const obstacles = [];
  const rods = [];
  const posts = new Map();
  let length = 0;

  function lawnSide(x, z, nx, nz) {
    const left = surfaceName(sample(x + nx * 0.45, z + nz * 0.45));
    const right = surfaceName(sample(x - nx * 0.45, z - nz * 0.45));
    if (left === "park lawn" && paving.has(right)) return 1;
    if (right === "park lawn" && paving.has(left)) return -1;
    return 0;
  }

  for (const { a, b } of pavingEdges(world.groundMeshes)) {
    const dx = b[0] - a[0];
    const dz = b[2] - a[2];
    const span = Math.hypot(dx, dz);
    if (span < 0.06) continue;
    const nx = -dz / span;
    const nz = dx / span;
    const pieces = Math.ceil(span / 0.8);
    for (let i = 0; i < pieces; i++) {
      const t0 = i / pieces;
      const t1 = (i + 1) / pieces;
      const midpoint = (t0 + t1) / 2;
      const x = a[0] + dx * midpoint;
      const z = a[2] + dz * midpoint;
      const side = lawnSide(x, z, nx, nz);
      if (!side || !inPark(x, z)) continue;
      // Reject a short bay crossing the mouth of another paved path.
      if (
        ![t0 * 0.8 + t1 * 0.2, t0 * 0.2 + t1 * 0.8].every(
          (t) => lawnSide(a[0] + dx * t, a[2] + dz * t, nx, nz) === side,
        )
      )
        continue;
      // Overlapping paving and the narrow curb can move the visible grass edge
      // slightly beyond the source edge. Locate that edge before placing metal.
      let pathOffset = -0.45;
      let grassOffset = 0.45;
      for (let step = 0; step < 6; step++) {
        const offset = (pathOffset + grassOffset) / 2;
        if (
          surfaceName(
            sample(x + nx * side * offset, z + nz * side * offset),
          ) === "park lawn"
        )
          grassOffset = offset;
        else pathOffset = offset;
      }
      const inset = grassOffset + 0.04;
      const start = [
        a[0] + dx * t0 + nx * side * inset,
        a[2] + dz * t0 + nz * side * inset,
      ];
      const end = [
        a[0] + dx * t1 + nx * side * inset,
        a[2] + dz * t1 + nz * side * inset,
      ];
      if (![start, end].every(([px, pz]) => inPark(px, pz))) continue;
      const key = [start, end]
        .map((p) => p.map((v) => Math.round(v * 50)).join(":"))
        .sort()
        .join("/");
      if (seen.has(key)) continue;
      seen.add(key);
      const ground = [start, end].map(([px, pz]) => sample(px, pz));
      if (ground.some((surface) => !surface)) continue;
      const p = [start[0], ground[0].y, start[1]];
      const q = [end[0], ground[1].y, end[1]];
      segments.push({ start: p, end: q, lawnNormal: [nx * side, nz * side] });
      length += span / pieces;
      for (const y of [0.1, 0.27, 0.44, 0.61, 0.7])
        rods.push({
          a: [p[0], p[1] + y, p[2]],
          b: [q[0], q[1] + y, q[2]],
          radius: 0.009,
        });
      const wires = Math.ceil(span / pieces / 0.15);
      for (let j = 0; j <= wires; j++) {
        const t = j / wires;
        const base = p.map((v, k) => v + (q[k] - v) * t);
        rods.push({
          a: base,
          b: [base[0], base[1] + height, base[2]],
          radius: 0.007,
        });
      }
      for (const base of [p, q]) {
        const postKey = [base[0], base[2]]
          .map((v) => Math.round(v * 20))
          .join(":");
        if (!posts.has(postKey)) posts.set(postKey, base);
      }
      obstacles.push([
        [start[0] + nx * 0.035, start[1] + nz * 0.035],
        [end[0] + nx * 0.035, end[1] + nz * 0.035],
        [end[0] - nx * 0.035, end[1] - nz * 0.035],
        [start[0] - nx * 0.035, start[1] - nz * 0.035],
      ]);
    }
  }

  for (const base of posts.values())
    rods.push({
      a: base,
      b: [base[0], base[1] + height + 0.045, base[2]],
      radius: 0.021,
    });
  if (rods.length) {
    const geometry = new THREE.CylinderGeometry(1, 1, 1, 6);
    const material = new THREE.MeshStandardMaterial({
      color: "#27382f",
      roughness: 0.81,
      metalness: 0.22,
    });
    const mesh = new THREE.InstancedMesh(geometry, material, rods.length);
    mesh.name = "Low dark wire lawn fences";
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    const center = new THREE.Vector3();
    const direction = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    const rotation = new THREE.Quaternion();
    const scale = new THREE.Vector3();
    const matrix = new THREE.Matrix4();
    rods.forEach((rod, i) => {
      a.fromArray(rod.a);
      b.fromArray(rod.b);
      direction.subVectors(b, a);
      scale.set(rod.radius, direction.length(), rod.radius);
      rotation.setFromUnitVectors(up, direction.normalize());
      center.addVectors(a, b).multiplyScalar(0.5);
      mesh.setMatrixAt(i, matrix.compose(center, rotation, scale));
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    mesh.receiveShadow = true;
    mesh.castShadow = false;
    mesh.updateMatrix();
    mesh.matrixAutoUpdate = false;
    root.add(mesh);
  }
  const metadata = {
    segments,
    length,
    height,
    posts: posts.size,
    rods: rods.length,
  };
  root.userData.fences = {
    bays: segments.length,
    length,
    height,
    posts: posts.size,
  };
  return { root, obstacles, metadata };
}
