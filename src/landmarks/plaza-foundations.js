import * as THREE from "three";

// The exported building floors sit at their raised plaza datums even where
// the surrounding city map shows a lower sidewalk or service lot.
const floorDatums = {
  stern: [2.89, 4.253],
  courant: [3.752],
};
const sceneFloor = -0.13;
const tolerance = 0.018;

function sourceFloorAt(source, base, normal, ray) {
  ray.ray.origin.copy(base).addScaledVector(normal, -0.065);
  ray.ray.origin.y += 0.075;
  return ray
    .intersectObject(source)
    .some(({ point }) => Math.abs(point.y - base.y) < tolerance);
}

function baseEdges(source, datums) {
  const { index, attributes } = source.geometry;
  const { position, color } = attributes;
  const edges = [];
  const points = Array.from({ length: 3 }, () => new THREE.Vector3());
  const ray = new THREE.Raycaster(
    undefined,
    new THREE.Vector3(0, -1, 0),
    0,
    0.17,
  );

  for (let i = 0; i < (index?.count ?? position.count); i += 3) {
    const ids = [0, 1, 2].map((j) => index?.getX(i + j) ?? i + j);
    for (const [j, id] of ids.entries()) {
      points[j]
        .fromBufferAttribute(position, id)
        .applyMatrix4(source.matrixWorld);
    }
    const heights = points.map(({ y }) => y);
    const level = Math.min(...heights);
    if (
      !datums.some((datum) => Math.abs(level - datum) < 0.005) ||
      Math.max(...heights) - level < 0.3
    )
      continue;
    const bottom = points.filter(({ y }) => y - level < tolerance);
    if (bottom.length !== 2 || bottom[0].distanceTo(bottom[1]) < 0.03) continue;
    const normal = points[1]
      .clone()
      .sub(points[0])
      .cross(points[2].clone().sub(points[0]))
      .normalize();
    if (Math.abs(normal.y) > 0.015) continue;
    normal.setY(0).normalize();

    // Two low vertices alone could belong to a canopy or an upper inset.
    // Keep the edge only if the original building floor meets the wall.
    const middle = bottom[0].clone().lerp(bottom[1], 0.5);
    if (!sourceFloorAt(source, middle, normal, ray)) {
      normal.negate();
      if (!sourceFloorAt(source, middle, normal, ray)) continue;
    }
    edges.push({
      a: bottom[0].clone(),
      b: bottom[1].clone(),
      normal,
      color: new THREE.Color().fromBufferAttribute(color, ids[0]),
    });
  }
  return edges;
}

function sampledBase(point, normal, sampleGround) {
  // Use the surface just outside the wall. The raised plaza farther out
  // would conceal the genuine low strip between the slab and the shell.
  for (const offset of [0.065, 0.2, 0.45, 0.8, 1.25, 1.9, 2.7]) {
    const hit = sampleGround(
      point.x + normal.x * offset,
      point.z + normal.z * offset,
    );
    if (hit) return Math.max(sceneFloor, hit.y - 0.025);
  }
  return sceneFloor;
}

function fitBuildingFoundation(building, type, sampleGround) {
  const source = building.children.find((object) => object.isMesh);
  const positions = [];
  const colors = [];
  const found = [];
  for (const { a, b, normal, color } of baseEdges(source, floorDatums[type])) {
    // Follow elevation changes along each real wall plane, including the
    // transition between the plaza slab and street at the north entrance.
    const count = Math.ceil(a.distanceTo(b) / 0.65);
    const base = [];
    for (let i = 0; i <= count; i++) {
      const top = a.clone().lerp(b, i / count);
      const y = sampledBase(top, normal, sampleGround);
      base.push({
        top,
        lower: top.clone().setY(Math.min(top.y, y)),
      });
    }
    let sections = 0;
    for (let i = 1; i < base.length; i++) {
      const p = base[i - 1];
      const q = base[i];
      if (Math.max(p.top.y - p.lower.y, q.top.y - q.lower.y) < 0.048) continue;
      // Select the original outward-facing winding for normal lighting.
      const vertices = [p.lower, q.lower, q.top, p.lower, q.top, p.top];
      const face = q.lower
        .clone()
        .sub(p.lower)
        .cross(q.top.clone().sub(p.lower));
      if (face.dot(normal) < 0) vertices.reverse();
      for (const vertex of vertices) {
        positions.push(vertex.x, vertex.y, vertex.z);
        colors.push(color.r, color.g, color.b);
      }
      sections++;
    }
    if (sections)
      found.push({
        endpoints: [a.toArray(), b.toArray()],
        outward: normal.toArray(),
        sections,
      });
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const material = source.material.clone();
  // The source window shader is not cloned. The new base is solid masonry.
  material.emissive.set(0x000000);
  material.emissiveIntensity = 0;
  delete material.userData.nightEmission;
  delete material.userData.campusBuildingLight;
  material.side = THREE.DoubleSide;
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name =
    type === "stern"
      ? "Stern ground-floor masonry"
      : "Courant ground-floor masonry";
  mesh.userData.sections = found;
  return mesh;
}

export function buildPlazaFoundations(stern, courant, sampleGround) {
  const group = new THREE.Group();
  group.name = "Stern and Courant foundations";
  group.add(
    fitBuildingFoundation(stern, "stern", sampleGround),
    fitBuildingFoundation(courant, "courant", sampleGround),
  );
  return group;
}
