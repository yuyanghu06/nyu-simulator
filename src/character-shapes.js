import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Each row is [height, half width, half depth, forward offset, chamfer].
// Eight corners keep the main planes broad while catching light on the edges.
function makeProfile(rows) {
  const rings = rows.map(([y, x, z, forward, cut]) => [
    [-x * cut, y, forward + z],
    [x * cut, y, forward + z],
    [x, y, forward + z * cut],
    [x, y, forward - z * cut],
    [x * cut, y, forward - z],
    [-x * cut, y, forward - z],
    [-x, y, forward - z * cut],
    [-x, y, forward + z * cut],
  ]);
  const positions = [];
  const colors = [];
  const faceTints = [1, 0.97, 0.92, 0.95, 0.96, 0.93, 0.9, 0.97];
  function addTriangle(first, second, third, tint) {
    for (const vertex of [first, second, third]) {
      positions.push(...vertex);
      const shade = (0.94 + vertex[1] * 0.14) * tint;
      colors.push(shade, shade, 0.018 + shade * 0.982);
    }
  }
  for (let level = 1; level < rings.length; level++) {
    const lower = rings[level - 1];
    const upper = rings[level];
    for (let side = 0; side < 8; side++) {
      const next = (side + 1) % 8;
      const tint = faceTints[side];
      addTriangle(lower[side], lower[next], upper[next], tint);
      addTriangle(lower[side], upper[next], upper[side], tint);
    }
  }
  const bottom = rings[0];
  const top = rings.at(-1);
  for (let i = 1; i < 7; i++) {
    addTriangle(bottom[0], bottom[i + 1], bottom[i], 0.9);
    addTriangle(top[0], top[i], top[i + 1], 1.01);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

const shapes = {
  body: makeProfile([
    [-0.5, 0.36, 0.42, 0, 0.69],
    [-0.38, 0.4, 0.48, -0.01, 0.72],
    [0.33, 0.5, 0.5, 0, 0.72],
    [0.5, 0.39, 0.34, -0.005, 0.65],
  ]),
  limb: makeProfile([
    [-0.5, 0.33, 0.35, 0.01, 0.59],
    [-0.15, 0.4, 0.43, 0.028, 0.66],
    [0.3, 0.5, 0.5, 0, 0.62],
    [0.5, 0.43, 0.4, 0, 0.58],
  ]),
  sleeve: makeProfile([
    [-0.5, 0.33, 0.34, 0.05, 0.64],
    [-0.19, 0.38, 0.44, 0.03, 0.59],
    [0.25, 0.5, 0.48, -0.018, 0.53],
    [0.43, 0.46, 0.45, 0, 0.52],
    [0.5, 0.28, 0.31, 0.018, 0.59],
  ]),
  hand: makeProfile([
    [-0.5, 0.31, 0.31, 0.014, 0.62],
    [-0.28, 0.49, 0.45, 0.037, 0.65],
    [0.18, 0.5, 0.5, 0, 0.7],
    [0.5, 0.31, 0.36, 0, 0.62],
  ]),
  head: makeProfile([
    [-0.5, 0.29, 0.31, 0.089, 0.68],
    [-0.33, 0.38, 0.43, 0.045, 0.7],
    [-0.07, 0.47, 0.49, -0.003, 0.79],
    [0.18, 0.5, 0.5, 0, 0.77],
    [0.39, 0.43, 0.43, -0.019, 0.76],
    [0.5, 0.28, 0.26, -0.028, 0.66],
  ]),
  shoe: makeProfile([
    [-0.5, 0.43, 0.48, 0, 0.75],
    [-0.32, 0.5, 0.5, 0, 0.72],
    [0.05, 0.48, 0.49, 0, 0.72],
    [0.5, 0.36, 0.28, -0.18, 0.69],
  ]),
  round: makeProfile([
    [-0.5, 0.34, 0.35, 0, 0.7],
    [-0.27, 0.5, 0.5, 0, 0.75],
    [0.28, 0.5, 0.5, 0, 0.75],
    [0.5, 0.33, 0.33, 0, 0.73],
  ]),
};

const materials = new Map();
const crowdGeometries = new Map();

export function tinted(color, tint, amount) {
  return (
    "#" +
    new THREE.Color(color).lerp(new THREE.Color(tint), amount).getHexString()
  );
}

export function characterMaterial(color) {
  if (!materials.has(color)) {
    materials.set(
      color,
      new THREE.MeshStandardMaterial({
        color,
        vertexColors: true,
        roughness: 0.88,
      }),
    );
  }
  return materials.get(color);
}

export function characterShape(shape) {
  return shapes[shape];
}

export function addCharacterPart(
  parent,
  shape,
  dimensions,
  position,
  color,
  crowd = false,
) {
  const template = characterShape(shape);
  let geometry;
  if (crowd) {
    // Offstage crowd rigs share their geometry. Only the instanced copies draw.
    const key = [shape, ...dimensions].join("/");
    if (!crowdGeometries.has(key))
      crowdGeometries.set(key, template.clone().scale(...dimensions));
    geometry = crowdGeometries.get(key);
  } else {
    // Individual avatars own their geometry so a departing peer can release it.
    geometry = template.clone().scale(...dimensions);
  }
  const mesh = new THREE.Mesh(geometry, characterMaterial(color));
  mesh.userData.form = shape;
  mesh.userData.dimensions = dimensions;
  mesh.position.set(...position);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

// A face or bag moves as a unit. Combine its same-color details before drawing
// individual players and actors. Crowd details are already instanced by shape.
export function combineCharacterParts(parts) {
  const [first, ...rest] = parts;
  const geometries = parts.map((part) => {
    part.updateMatrix();
    return part.geometry.applyMatrix4(part.matrix);
  });
  first.geometry = mergeGeometries(geometries);
  first.position.set(0, 0, 0);
  first.rotation.set(0, 0, 0);
  for (const part of rest) part.removeFromParent();
  for (const geometry of geometries) geometry.dispose();
}
