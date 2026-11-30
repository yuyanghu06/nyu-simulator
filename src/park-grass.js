import * as THREE from "three";
import dressing from "./data/street-dressing.json" with { type: "json" };
import { grassBlade } from "./grass-blade.js";

// Wider pockets along the routes people see when walking past the fountain,
// the arch, and the performance area. Angles follow the nearby lawn edge.
const mainPatches = [
  [-5.06, -40.19, 2.19],
  [43.78, -25.79, 0.8],
  [-11.33, -36.52, 3.14],
  [23.72, -12.69, -1.96],
  [-45.47, -9.8, 1.87],
  [25.53, -5.25, -1.7],
  [25.62, 4.32, -1.41],
  [0.03, 34.63, -0.27],
  [-23.68, 33.68, 0.32],
  [-35.81, 27.64, 2.4],
  [-77.66, -3.42, -2.54],
  [20.04, 52.24, -1.53],
  [68.32, 31.66, -0.16],
  [76.44, 47.06, -2.32],
  [-52.77, -16.12, 0.56],
  [45.08, 71, 1.34],
  [-129.88, -12.37, -2.52],
];

const colors = ["#607747", "#6e8b51", "#829554", "#58764a", "#979b58"].map(
  (color) => new THREE.Color(color),
);
const fullTurn = Math.PI * 2;
const lawn = (surface) => surface?.name === "Park_lawn";

function randomAt(x, z) {
  let state =
    Math.imul(Math.round(x * 153685), 1597334677) ^
    Math.imul(Math.round(z * 51683), 1640531513);
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function lawnPatches(collision, segments) {
  const patches = mainPatches.map(([x, z, angle]) => ({
    x,
    z,
    angle,
    featured: true,
  }));
  for (const {
    start,
    end,
    lawnNormal: [nx, nz],
  } of segments) {
    const edgeX = (start[0] + end[0]) / 2;
    const edgeZ = (start[2] + end[2]) / 2;
    const random = randomAt(edgeX, edgeZ);
    if (random() > 0.14) continue;
    const inset = 1.2 + random() * 2.7;
    const x = edgeX + nx * inset;
    const z = edgeZ + nz * inset;
    if (!lawn(collision.sampleGround(x, z))) continue;
    if (patches.some((patch) => Math.hypot(x - patch.x, z - patch.z) < 7))
      continue;
    const angle = Math.atan2(end[2] - start[2], end[0] - start[0]);
    patches.push({ x, z, angle, featured: false });
  }
  return patches;
}

function bladeFits(collision, x, z, y, yaw, halfWidth, height, bend) {
  const sin = Math.sin(yaw);
  const cos = Math.cos(yaw);
  const points = [
    [cos * (halfWidth + 0.055), -sin * (halfWidth + 0.055)],
    [-cos * (halfWidth + 0.055), sin * (halfWidth + 0.055)],
    [sin * bend * 0.29, cos * bend * 0.29],
    [sin * (bend + 0.055), cos * (bend + 0.055)],
  ];
  for (const [dx, dz] of points) {
    if (!lawn(collision.sampleGround(x + dx, z + dz))) return false;
  }
  return !collision.isBlocked(
    x + sin * bend * 0.5,
    z + cos * bend * 0.5,
    bend * 0.5 + halfWidth + 0.075,
    { bottom: y - 0.012, top: y + height },
  );
}

function addPatch(blades, collision, { x, z, angle, featured }) {
  const random = randomAt(x, z);
  const major = featured ? 1.55 + random() * 0.38 : 0.7 + random() * 0.9;
  const minor = featured ? 0.67 + random() * 0.25 : 0.43 + random() * 0.51;
  const tufts = featured
    ? 18 + Math.floor(random() * 12)
    : 4 + Math.floor(random() * 11);
  const accent = Math.floor(random() * colors.length);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);

  // A handful of lower tufts extends each patch into the lawn.
  const vergeTufts = featured ? 8 : 3;
  for (let tuft = 0; tuft < tufts + vergeTufts; tuft++) {
    const short = tuft >= tufts;
    const theta = random() * fullTurn;
    const radius = random() ** 0.65;
    const dx = Math.cos(theta) * radius * major * (short ? 1.65 : 1);
    const dz = Math.sin(theta) * radius * minor * (short ? 1.5 : 1);
    const cx = x + cos * dx - sin * dz;
    const cz = z + sin * dx + cos * dz;
    // Leave the existing ornamental flower beds visible.
    if (
      dressing.plantings.some(([px, pz]) => Math.hypot(cx - px, cz - pz) < 1.4)
    )
      continue;
    const size = (0.78 + random() * 0.3) * (short ? 0.57 : 1);
    const count = short
      ? 5 + Math.floor(random() * 4)
      : 6 + Math.floor(random() * 8);
    for (let i = 0; i < count; i++) {
      const yaw = random() * fullTurn;
      const spread = 0.04 + random() * 0.23;
      const bx = cx + Math.sin(yaw) * spread;
      const bz = cz + Math.cos(yaw) * spread;
      const ground = collision.sampleGround(bx, bz);
      if (!lawn(ground)) continue;
      const tall = random() < 0.12 && !short;
      const height =
        size * (tall ? 0.7 + random() * 0.16 : 0.36 + random() * 0.35);
      const halfWidth = 0.016 + random() * 0.027;
      const bend = height * (0.18 + random() * 0.32);
      if (!bladeFits(collision, bx, bz, ground.y, yaw, halfWidth, height, bend))
        continue;
      const color = (accent + Math.floor(random() * 3)) % colors.length;
      blades.push({
        x: bx,
        y: ground.y - 0.008,
        z: bz,
        yaw,
        halfWidth,
        height,
        bend,
        color,
      });
    }
  }
}

export function createParkGrass(collision, fenceSegments) {
  const blades = [];
  const patches = [];
  for (const patch of lawnPatches(collision, fenceSegments)) {
    const first = blades.length;
    addPatch(blades, collision, patch);
    if (blades.length > first)
      patches.push({ x: patch.x, z: patch.z, count: blades.length - first });
  }
  const geometry = grassBlade(1, 1, 1);
  geometry.setAttribute(
    "color",
    new THREE.Float32BufferAttribute(
      [
        0.55, 0.61, 0.44, 0.55, 0.61, 0.44, 0.86, 0.91, 0.76, 0.86, 0.91, 0.76,
        1.13, 1.12, 0.94,
      ],
      3,
    ),
  );
  const breezeTime = { value: -1 };
  const material = new THREE.MeshStandardMaterial({
    side: THREE.DoubleSide,
    vertexColors: true,
    roughness: 1,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.breezeTime = breezeTime;
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform float breezeTime;",
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
      if (breezeTime >= 0.0) {
        vec2 base = instanceMatrix[3].xz;
        float wave = sin(dot(base, vec2(0.43, 0.26)) - breezeTime * 1.85);
        vec2 drift = vec2(0.8, 0.6) * (wave * 0.042 * position.y * position.y);
        // Undo the blade's rotation and width/depth scaling to keep the
        // breeze aligned across all blades. Both roots stay exactly still.
        vec2 right = instanceMatrix[0].xz;
        vec2 forward = instanceMatrix[2].xz;
        transformed.x += dot(drift, right) / dot(right, right);
        transformed.z += dot(drift, forward) / dot(forward, forward);
      }`,
      );
  };
  const mesh = new THREE.InstancedMesh(geometry, material, blades.length);
  mesh.name = "Tall grass on Washington Square lawns";
  mesh.receiveShadow = true;
  const transform = new THREE.Matrix4();
  const scale = new THREE.Vector3();
  blades.forEach(({ x, y, z, yaw, halfWidth, height, bend, color }, i) => {
    transform.makeRotationY(yaw).scale(scale.set(halfWidth, height, bend));
    transform.setPosition(x, y, z);
    mesh.setMatrixAt(i, transform);
    mesh.setColorAt(i, colors[color]);
  });
  mesh.computeBoundingSphere();
  mesh.updateMatrix();
  mesh.matrixAutoUpdate = false;
  mesh.userData.grass = { blades: blades.length, patches };
  return {
    root: mesh,
    update(elapsed, motionAllowed) {
      breezeTime.value = motionAllowed ? elapsed : -1;
    },
  };
}
