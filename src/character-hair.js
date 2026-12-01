import * as THREE from "three";
import { characterMaterial } from "./character-shapes.js";

// Each section follows a row of beveled rings. The back panels have shallow
// ridges and different widths so the long hair catches light in loose waves.
const ring = [
  [-0.58, 1, 1.06],
  [0.58, 1, 1],
  [1, 0.51, 0.9],
  [0.95, -0.47, 0.86],
  [0.63, -0.9, 1.16],
  [0.36, -1, 1.04],
  [0.2, -0.94, 0.88],
  [-0.14, -1, 1.17],
  [-0.42, -0.93, 0.9],
  [-0.62, -0.96, 1.02],
  [-1, -0.42, 0.92],
  [-1, 0.53, 1.08],
];

// Rows store the center, half width, half depth, and rise across the section.
function addSection(face, color, rows) {
  const sections = rows.map(([x, y, z, width, depth, slope]) =>
    ring.map(([u, v]) => [x + width * u, y + slope * u, z + depth * v]),
  );
  const positions = [];
  const colors = [];
  function addTriangle(a, b, c, shade) {
    positions.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i += 1) colors.push(shade, shade, shade);
  }

  for (let row = 1; row < sections.length; row += 1) {
    const upper = sections[row - 1];
    const lower = sections[row];
    for (const [side, [, , shade]] of ring.entries()) {
      const next = (side + 1) % ring.length;
      addTriangle(upper[side], lower[side], lower[next], shade);
      addTriangle(upper[side], lower[next], upper[next], shade);
    }
  }
  const crown = sections[0];
  const ends = sections.at(-1);
  for (let side = 1; side < ring.length - 1; side += 1) {
    addTriangle(crown[0], crown[side], crown[side + 1], 1);
    addTriangle(ends[0], ends[side + 1], ends[side], 0.78);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const part = new THREE.Mesh(geometry, characterMaterial(color));
  part.castShadow = true;
  face.add(part);
  return part;
}

export function buildLongHair(face, color, sheen) {
  // The back flares out where it meets the hood and then lies over the bag.
  const back = addSection(face, color, [
    [0.013, 0.192, -0.019, 0.052, 0.067, -0.005],
    [0.012, 0.166, -0.025, 0.111, 0.105, -0.008],
    [0.004, 0.107, -0.041, 0.144, 0.129, -0.003],
    [0, 0.016, -0.068, 0.15, 0.122, 0.006],
    [0.003, -0.072, -0.105, 0.145, 0.105, 0.013],
    [0.005, -0.157, -0.155, 0.15, 0.099, 0.01],
    [-0.003, -0.222, -0.204, 0.165, 0.092, -0.009],
    [-0.008, -0.296, -0.249, 0.17, 0.077, -0.015],
    [0, -0.359, -0.266, 0.162, 0.06, 0],
    [0.012, -0.421, -0.284, 0.137, 0.046, 0.014],
    [0.004, -0.457, -0.301, 0.085, 0.027, 0.017],
    [-0.025, -0.479, -0.305, 0.027, 0.009, 0.006],
  ]);
  // The wider sweep starts just off-center. The other side tucks by the ear
  // before both locks arc forward over the shoulders.
  const sweep = addSection(face, color, [
    [0.041, 0.191, 0.067, 0.034, 0.022, 0.003],
    [-0.015, 0.163, 0.087, 0.079, 0.04, 0.02],
    [-0.043, 0.108, 0.089, 0.091, 0.046, 0.037],
    [-0.117, 0.066, 0.051, 0.056, 0.066, 0.038],
    [-0.147, -0.024, 0.036, 0.046, 0.076, 0.005],
    [-0.146, -0.132, 0.065, 0.044, 0.08, -0.018],
    [-0.153, -0.218, 0.126, 0.047, 0.069, -0.012],
    [-0.156, -0.312, 0.184, 0.042, 0.041, 0.006],
    [-0.135, -0.379, 0.191, 0.036, 0.029, 0.02],
    [-0.113, -0.418, 0.204, 0.014, 0.014, 0.009],
  ]);
  const tuck = addSection(face, color, [
    [0.058, 0.18, 0.045, 0.033, 0.034, -0.008],
    [0.106, 0.134, 0.041, 0.052, 0.051, -0.024],
    [0.139, 0.073, 0.013, 0.041, 0.068, -0.016],
    [0.156, -0.018, -0.007, 0.036, 0.062, -0.013],
    [0.157, -0.127, 0.027, 0.041, 0.075, 0.004],
    [0.161, -0.218, 0.11, 0.048, 0.059, 0.01],
    [0.174, -0.309, 0.168, 0.039, 0.046, -0.011],
    [0.154, -0.371, 0.191, 0.031, 0.027, -0.018],
    [0.127, -0.397, 0.199, 0.01, 0.01, -0.003],
  ]);
  const gloss = addSection(face, sheen, [
    [0.031, 0.188, 0.085, 0.017, 0.011, 0.007],
    [-0.018, 0.171, 0.124, 0.025, 0.009, 0.015],
    [-0.067, 0.141, 0.124, 0.023, 0.011, 0.025],
    [-0.107, 0.101, 0.111, 0.018, 0.009, 0.024],
    [-0.135, 0.06, 0.107, 0.004, 0.004, 0.004],
  ]);
  return { base: [back, sweep, tuck], gloss };
}
