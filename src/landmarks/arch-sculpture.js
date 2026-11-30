import * as THREE from "three";

const stone = "#dfdcd4",
  raised = "#e9e6de",
  shade = "#ccc9c1";

export function wreath(b, x, y, z, r, s = 1) {
  b.ring(x, y, z, r, r * 0.065, stone);
  for (let i = 0; i < 22; i++) {
    const a = (i * Math.PI * 2) / 22;
    b.ellipsoid(
      x + Math.cos(a) * r,
      y + Math.sin(a) * r,
      z + s * 0.03,
      r * 0.13,
      r * 0.27,
      0.065,
      raised,
      [0, 0, a - 0.55],
    );
  }
}

export function star(b, x, y, z, r, side) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    const p = [
      Math.cos(a) * r * (i % 2 ? 0.42 : 1),
      Math.sin(a) * r * (i % 2 ? 0.42 : 1),
    ];
    if (i) shape.lineTo(...p);
    else shape.moveTo(...p);
  }
  shape.closePath();
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelSize: 0.015,
    bevelThickness: 0.015,
    bevelSegments: 1,
  });
  b.add(g, raised, b.transform([x, y, z], [0, side < 0 ? Math.PI : 0, 0]));
}

export function eagle(b, side, y) {
  const z = side * 3.21;
  b.ellipsoid(0, y, z, 0.27, 0.53, 0.17, raised);
  b.ellipsoid(0, y + 0.59, z, 0.16, 0.21, 0.19, raised);
  b.ellipsoid(0.13, y + 0.59, z + side * 0.09, 0.14, 0.06, 0.09, shade);
  for (const wing of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const dx = 0.28 + i * 0.14;
      b.ellipsoid(
        wing * dx,
        y + 0.23 + i * 0.035,
        z - side * 0.02,
        0.15,
        0.51 - i * 0.025,
        0.095,
        i % 2 ? stone : raised,
        [0, 0, wing * (-0.65 - i * 0.065)],
      );
    }
    b.ellipsoid(wing * 0.16, y - 0.48, z, 0.13, 0.3, 0.11, stone, [
      0,
      0,
      wing * 0.26,
    ]);
  }
}

export function trophyPanel(b, x, side) {
  const z = side * 3.045,
    cy = 12.75;
  b.box(x, cy, side * 3.015, 2.65, 5.7, 0.05, "#d6d3cb");
  for (const dx of [-1.39, 1.39]) b.box(x + dx, cy, z, 0.09, 5.9, 0.11, raised);
  for (const dy of [-2.92, 2.92])
    b.box(x, cy + dy, z, 2.86, 0.09, 0.11, raised);
  wreath(b, x, cy + 0.1, z + side * 0.1, 0.81, side);
  b.ring(x, cy + 0.1, z + side * 0.09, 0.65, 0.055, raised);
  b.ellipsoid(x, cy + 0.13, z + side * 0.08, 0.55, 0.66, 0.1, stone);
  // Shield and crossed trophies, with draped banners above and below.
  b.box(x, cy + 0.13, z + side * 0.2, 0.68, 0.62, 0.11, raised);
  for (const direction of [-1, 1]) {
    b.tube(
      [
        [x - direction, cy - 1.9, z],
        [x, cy - 1.1, z + side * 0.12],
        [x + direction, cy - 0.6, z],
      ],
      0.055,
      raised,
    );
    b.tube(
      [
        [x - 1.1, cy + 2.1, z],
        [x, cy + 1.45, z + side * 0.15],
        [x + 1.1, cy + 2.1, z],
      ],
      0.07,
      raised,
    );
    for (let f = 0; f < 3; f++)
      b.tube(
        [
          [x + direction * 1.06, cy + 2.2 - f * 0.12, z],
          [x + direction * 0.6, cy + 1.7 - f * 0.1, z + side * 0.15],
          [x, cy + 1.6 - f * 0.1, z],
        ],
        0.045,
        stone,
      );
  }
  star(b, x, cy + 0.1, z + side * 0.27, 0.24, side);
}

function figure(b, x, y, z, scale, relief = false, robe = false) {
  const s = scale,
    d = relief ? 0.36 : 1;
  const e = (dx, dy, dz, w, h, depth, color = raised, rot) =>
    b.ellipsoid(
      x + dx * s,
      y + dy * s,
      z + dz * s,
      w * s,
      h * s,
      depth * s * d,
      color,
      rot,
    );
  // A continuous coat silhouette and long curved folds replace game-avatar blocks.
  const profile = [
    [0, 0],
    [0.38, 0.02],
    [0.44, 0.22],
    [0.36, 0.65],
    [0.29, 1.4],
    [0.38, 2.12],
    [0.54, 2.48],
    [0.46, 2.72],
    [0.24, 2.84],
    [0, 2.84],
  ];
  const lathe = new THREE.LatheGeometry(
    profile.map(([r, h]) => new THREE.Vector2(r, h)),
    20,
  );
  b.add(lathe, stone, b.transform([x, y, z], [0, 0, 0], [s, s, s * d]));
  e(0, 3.12, 0.02, 0.27, 0.37, 0.26);
  e(0, 3.23, -0.12, 0.33, 0.31, 0.21, stone);
  e(-0.27, 3.02, -0.04, 0.12, 0.21, 0.17, stone);
  e(0.27, 3.02, -0.04, 0.12, 0.21, 0.17, stone);
  e(0, 3.1, 0.25, 0.065, 0.1, 0.045);
  for (const dir of [-1, 1]) {
    e(dir * 0.18, 0.15, 0.1, 0.17, 0.14, 0.33, shade);
    e(dir * 0.48, 2.2, 0.06, 0.19, 0.51, 0.19, raised, [0, 0, dir * 0.14]);
    e(dir * 0.44, 1.73, 0.2, 0.14, 0.31, 0.15, stone, [0, 0, -dir * 0.1]);
    e(dir * 0.39, 1.49, 0.27, 0.12, 0.14, 0.11);
    for (let i = 0; i < 3; i++)
      b.tube(
        [
          [x + dir * (0.11 + i * 0.1) * s, y + 0.24 * s, z + 0.3 * s * d],
          [x + dir * (0.09 + i * 0.08) * s, y + 0.92 * s, z + 0.31 * s * d],
          [x + dir * (0.05 + i * 0.06) * s, y + 1.55 * s, z + 0.24 * s * d],
        ],
        0.025 * s,
        raised,
        10,
      );
  }
  if (robe) e(0.18, 1.5, 0.17, 0.32, 1, 0.13, stone, [0, 0, -0.17]);
}

export function washingtonGroup(b, x, war) {
  const z = 3.24,
    y = 6.0;
  b.box(x, y - 0.3, 3.36, 2.65, 0.5, 1.18, stone);
  b.box(x, y - 0.61, 3.25, 2.82, 0.16, 1.28, raised);
  b.box(x, 8.65, 3.01, 2.85, 5.65, 0.13, "#d7d4cc");
  for (const dir of [-1, 1])
    figure(b, x + dir * 0.78, y + 0.65, 3.21, 0.95, true, true);
  figure(b, x, y, 3.64, 1.31, false, !war);
  if (war)
    b.tube(
      [
        [x, y + 0.55, 4.07],
        [x, y + 1.7, 4.1],
        [x, y + 2.05, 4.1],
      ],
      0.045,
      shade,
    );
  else b.box(x + 0.48, y + 1.95, 4.13, 0.22, 0.64, 0.15, raised, [0, 0, -0.15]);
  wreath(b, x, 14.25, 3.09, 0.73);
}

export function victory(b, dir, side) {
  const x = dir * 3.06,
    y = 14.88,
    z = side * 3.1;
  b.ellipsoid(x, y, z, 0.24, 0.55, 0.11, raised, [0, 0, dir * 0.72]);
  b.ellipsoid(x - dir * 0.36, y + 0.46, z, 0.16, 0.2, 0.12, raised);
  for (let i = 0; i < 6; i++)
    b.ellipsoid(
      x + dir * (0.14 + i * 0.19),
      y + 0.04 - i * 0.12,
      z,
      0.16,
      0.49,
      0.08,
      i % 2 ? stone : raised,
      [0, 0, dir * (0.35 + i * 0.07)],
    );
  b.tube(
    [
      [x - dir * 0.11, y + 0.19, z],
      [x - dir * 0.56, y + 0.58, z],
      [x - dir * 0.94, y + 0.62, z],
    ],
    0.075,
    raised,
  );
  b.tube(
    [
      [x + dir * 0.1, y - 0.23, z],
      [x + dir * 0.52, y - 0.63, z],
      [x + dir * 0.76, y - 1.17, z],
    ],
    0.11,
    stone,
  );
}
