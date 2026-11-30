import * as THREE from "three";
import { stoneBuilder, archBand, addInscription } from "./arch-kit.js";
import {
  wreath,
  star,
  eagle,
  trophyPanel,
  washingtonGroup,
  victory,
} from "./arch-sculpture.js";

// NYC Parks' monument inventory: 73′6″ high, 56′10″ wide, 30′ clear span.
// Decorative relief and depth are photo-informed approximations, not a scan.
export const ARCH_DIMENSIONS = Object.freeze({
  height: 22.4028,
  width: 17.3228,
  bodyWidth: 16,
  depth: 6,
  opening: 9.144,
  spring: 9.754,
});
const r = ARCH_DIMENSIONS.opening / 2,
  spring = ARCH_DIMENSIONS.spring;
const stone = "#e6e3dc",
  light = "#eeeae2",
  joint = "#d1cfc8";
const pierCenter = (8 + r) / 2,
  pierWidth = 8 - r;

function frame(b, x, y, z, w, h, side) {
  for (const dx of [-w / 2, w / 2]) b.box(x + dx, y, z, 0.075, h, 0.1, light);
  for (const dy of [-h / 2, h / 2]) b.box(x, y + dy, z, w, 0.075, 0.1, light);
  // A second narrow border gives the recessed panel a carved stone edge.
  for (const dy of [-h / 2 + 0.12, h / 2 - 0.12])
    b.box(x, y + dy, z - side * 0.025, w - 0.22, 0.025, 0.07, joint);
}

function buildStructure(b) {
  for (const dir of [-1, 1]) {
    const x = dir * pierCenter;
    b.box(x, spring / 2, 0, pierWidth, spring, 6, stone);
    b.box(x, 0.12, 0, pierWidth + 0.28, 0.24, 6.3, "#dcd9d1");
    b.box(x, 0.29, 0, pierWidth + 0.16, 0.1, 6.17, light);
    // Springing imposts wrap the full depth, including the passage walls.
    for (const [y, h, w, d] of [
      [9.47, 0.18, 0.12, 0.1],
      [9.64, 0.12, 0.25, 0.22],
      [9.79, 0.16, 0.39, 0.35],
      [9.92, 0.1, 0.26, 0.22],
    ])
      b.box(x, y, 0, pierWidth + w, h, 6 + d, light);
  }
  const shape = new THREE.Shape();
  shape.moveTo(-r, spring);
  shape.lineTo(-8, spring);
  shape.lineTo(-8, 16.72);
  shape.lineTo(8, 16.72);
  shape.lineTo(8, spring);
  shape.lineTo(r + 0.14, spring);
  shape.absarc(0, spring, r + 0.14, 0, Math.PI, false);
  shape.closePath();
  const shell = new THREE.ExtrudeGeometry(shape, {
    depth: 6,
    bevelEnabled: false,
    curveSegments: 80,
  });
  shell.translate(0, 0, -3);
  b.add(shell, stone);
  // Smooth layered archivolt mouldings on both principal faces.
  for (const side of [-1, 1]) {
    for (const [rr, w, d, z, c] of [
      [r, 0.1, 0.12, 3.05, light],
      [r + 0.12, 0.1, 0.19, 3.08, stone],
      [r + 0.25, 0.13, 0.15, 3.07, light],
      [r + 0.42, 0.07, 0.13, 3.05, joint],
      [r + 0.51, 0.11, 0.2, 3.09, light],
    ])
      archBand(b, rr, w, spring, d, side * z, c);
    for (const dir of [-1, 1])
      for (const dx of [0, 0.2, 0.39])
        b.box(
          dir * (r + dx + 0.04),
          4.92,
          side * 3.025,
          0.075,
          8.86,
          0.08,
          light,
        );
    // Voussoir joints follow the curved edge instead of drawing a faceted opening.
    for (let i = 1; i < 30; i++) {
      const a = (i * Math.PI) / 30;
      b.box(
        Math.cos(a) * (r + 0.36),
        spring + Math.sin(a) * (r + 0.36),
        side * 3.19,
        0.012,
        0.54,
        0.015,
        joint,
        [0, 0, a - Math.PI / 2],
      );
    }
    b.box(0, 15.42, side * 3.14, 0.65, 1.02, 0.38, light, [side * 0.1, 0, 0]);
  }
  // Frieze, projecting dentil cornice, setback attic and parapet.
  for (const [y, h, w, d, c] of [
    [16.48, 0.16, 16.18, 6.17, light],
    [16.68, 0.22, 16.23, 6.22, stone],
    [17.37, 1.16, 16.12, 6.1, stone],
    [18.04, 0.16, 16.3, 6.25, light],
    [18.34, 0.21, 16.53, 6.46, stone],
    [18.6, 0.23, 16.82, 6.68, light],
    [18.82, 0.19, 17.3228, 6.96, light],
    [19.04, 0.23, 16.76, 6.42, stone],
    [20.48, 2.65, 15.98, 5.64, stone],
    [21.85, 0.16, 16.12, 5.81, light],
    [22.04, 0.18, 16.44, 6.03, light],
    [22.2514, 0.3028, 16.18, 5.8, stone],
  ])
    b.box(0, y, 0, w, h, d, c);
}

function buildJoints(b) {
  for (const side of [-1, 1]) {
    for (let y = 0.8, row = 0; y < 16.5; y += 0.72, row++) {
      const halfOpening =
        y < spring
          ? r
          : y < spring + r
            ? Math.sqrt((r + 0.14) ** 2 - (y - spring) ** 2)
            : 0;
      for (const dir of [-1, 1]) {
        const width = 8 - halfOpening;
        if (width > 0)
          b.box(
            (dir * (8 + halfOpening)) / 2,
            y,
            side * 3.006,
            width,
            0.014,
            0.012,
            joint,
          );
        const x = dir * (row % 2 ? 6.98 : 5.78);
        if (Math.abs(x) > halfOpening + 0.3)
          b.box(x, y - 0.35, side * 3.008, 0.014, 0.68, 0.013, joint);
      }
    }
    for (let y = 0.8, row = 0; y < 16.5; y += 0.72, row++)
      for (const dir of [-1, 1]) {
        b.box(dir * 8.006, y, 0, 0.012, 0.014, 6, joint);
        b.box(
          dir * 8.008,
          y - 0.35,
          row % 2 ? 1.2 : -1.2,
          0.013,
          0.68,
          0.014,
          joint,
        );
      }
    for (const y of [19.72, 20.48, 21.22])
      b.box(0, y, side * 2.825, 15.98, 0.012, 0.012, joint);
  }
}

function buildCoffers(b) {
  // Nineteen curved bays by five depth bays reproduce the 95 coffer rhythm.
  const step = Math.PI / 19,
    dz = 6 / 5;
  for (let i = 0; i < 20; i++) {
    const a = i * step;
    b.box(
      Math.cos(a) * (r + 0.035),
      spring + Math.sin(a) * (r + 0.035),
      0,
      0.07,
      0.16,
      6,
      light,
      [0, 0, a - Math.PI / 2],
    );
  }
  for (let j = 0; j < 6; j++)
    archBand(b, r - 0.025, 0.16, spring, 0.065, -3 + j * dz, light);
  for (let i = 0; i < 19; i++)
    for (let j = 0; j < 5; j++) {
      const a = (i + 0.5) * step,
        z = -3 + (j + 0.5) * dz;
      // Recessed curved backing panels and shallow double border.
      archBand(
        b,
        r + 0.125,
        0.025,
        spring,
        dz - 0.11,
        z,
        "#c6c3bb",
        i * step + 0.012,
        (i + 1) * step - 0.012,
      );
      for (const edge of [-1, 1])
        archBand(
          b,
          r + 0.065,
          0.045,
          spring,
          0.035,
          z + edge * (dz / 2 - 0.11),
          stone,
          i * step + 0.025,
          (i + 1) * step - 0.025,
        );
      const cx = Math.cos(a) * (r + 0.06),
        cy = spring + Math.sin(a) * (r + 0.06);
      b.ellipsoid(cx, cy, z, 0.1, 0.1, 0.1, light);
      for (let p = 0; p < 6; p++) {
        const t = (p * Math.PI) / 3;
        const tangent = 0.13 * Math.cos(t);
        b.ellipsoid(
          cx - Math.sin(a) * tangent,
          cy + Math.cos(a) * tangent,
          z + 0.13 * Math.sin(t),
          0.065,
          0.065,
          0.065,
          stone,
        );
      }
    }
}

function buildDecorations(b) {
  for (const side of [-1, 1]) {
    const z = side * 3.13;
    // Repeating wreaths and stars below the large cornice, with W initials.
    for (let i = -6; i <= 6; i++) {
      const x = i * 1.12;
      if (Math.abs(x) < 1.1) continue;
      wreath(b, x, 17.38, z, 0.31, side);
      if (i % 2 === 0) star(b, x, 17.38, z + side * 0.045, 0.15, side);
      else {
        const y = 17.36;
        b.tube(
          [
            [x - 0.18, y + 0.17, z],
            [x - 0.09, y - 0.17, z],
            [x, y + 0.04, z],
            [x + 0.09, y - 0.17, z],
            [x + 0.18, y + 0.17, z],
          ],
          0.035,
          light,
          12,
        );
      }
    }
    for (let i = -24; i <= 24; i++)
      b.box(i * 0.33, 18.23, side * 3.22, 0.17, 0.26, 0.24, light);
    for (const dir of [-1, 1]) {
      frame(b, dir * 6.52, 20.5, side * 2.87, 2.23, 1.14, side);
      for (let f = 0; f < 3; f++)
        b.tube(
          [
            [dir * 6.52 - 1, 20.75 - f * 0.11, side * 2.91],
            [dir * 6.52, 20.17 - f * 0.08, side * 3.01],
            [dir * 6.52 + 1, 20.75 - f * 0.11, side * 2.91],
          ],
          0.055,
          light,
        );
      victory(b, dir, side);
      if (side < 0) trophyPanel(b, dir * pierCenter, side);
      else washingtonGroup(b, dir * pierCenter, dir < 0);
    }
    frame(b, 0, 20.52, side * 2.86, 10.77, 1.51, side);
    eagle(b, side, 17.5);
  }
}

/** Both visible pier bases and walk obstacles share these exact dimensions. */
export function archPierFootprints(root) {
  root.updateMatrixWorld(true);
  return [-1, 1].map((dir) => {
    const cx = dir * pierCenter,
      half = (pierWidth + 0.28) / 2;
    return [
      [cx - half, -3.15],
      [cx + half, -3.15],
      [cx + half, 3.15],
      [cx - half, 3.15],
    ].map(([x, z]) => {
      const p = root.localToWorld(new THREE.Vector3(x, 0, z));
      return [p.x, p.z];
    });
  });
}

export function createWashingtonArch(placement) {
  const root = new THREE.Group(),
    b = stoneBuilder();
  buildStructure(b);
  buildJoints(b);
  buildCoffers(b);
  buildDecorations(b);
  root.add(b.finish("Marble masonry, mouldings, coffers and carved relief"));
  addInscription(
    root,
    -1,
    [
      "LET US RAISE A STANDARD TO WHICH THE WISE",
      "AND THE HONEST CAN REPAIR. THE EVENT",
      "IS IN THE HAND OF GOD.  — WASHINGTON",
    ],
    10.42,
    20.52,
    1.35,
  );
  addInscription(
    root,
    1,
    [
      "TO COMMEMORATE THE ONE HUNDREDTH ANNIVERSARY",
      "OF THE INAUGURATION OF GEORGE WASHINGTON",
      "AS FIRST PRESIDENT OF THE UNITED STATES",
    ],
    10.42,
    20.52,
    1.35,
  );
  const ring = placement.data.footprint.slice(0, -1);
  root.position.set(
    ring.reduce((sum, p) => sum + p[0], 0) / ring.length,
    0.68,
    ring.reduce((sum, p) => sum + p[1], 0) / ring.length,
  );
  root.rotation.y = -Math.atan2(
    ring[1][1] - ring[0][1],
    ring[1][0] - ring[0][0],
  );
  root.userData.architecture = {
    dimensions: ARCH_DIMENSIONS,
    coffers: 95,
    north: "Washington in War and Peace, dedication",
    south: "Trophy panels, Washington quotation",
    source: "NYC Parks monument inventory; photo-informed original geometry",
    limitations:
      "Simplified original sculpture; approximate depth and fine relief",
  };
  return root;
}
