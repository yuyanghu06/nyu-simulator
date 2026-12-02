import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { bobstColoredSurface, bobstShadowMaterial } from "./bobst-materials.js";

const upholstery = ["#bca33e", "#783d46", "#b9674b", "#777345", "#963f48"];
const leg = "#343236";
const cream = "#dbcbb6";
const floorShadow = new THREE.PlaneGeometry(1, 1);
floorShadow.rotateX(-Math.PI / 2);

function furnishingBatch(root) {
  const pose = new THREE.Object3D();
  const part = new THREE.Vector3();
  const center = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const shapes = {
    fabric: { geometry: new RoundedBoxGeometry(1, 1, 1, 2, 0.12), parts: [] },
    box: { geometry: new THREE.BoxGeometry(1, 1, 1), parts: [] },
    round: { geometry: new THREE.CylinderGeometry(0.5, 0.5, 1, 24), parts: [] },
    shadow: { geometry: floorShadow, parts: [] },
  };
  function placeAt(x, z, yaw) {
    center.set(x, 0, z);
    return (shape, localX, y, localZ, sx, sy, sz, color, pitch = 0) => {
      part.set(localX, y, localZ).applyAxisAngle(up, yaw);
      pose.position.copy(center).add(part);
      pose.rotation.set(pitch, yaw, 0, "YXZ");
      pose.scale.set(sx, sy, sz);
      pose.updateMatrix();
      shapes[shape].parts.push({ matrix: pose.matrix.clone(), color });
    };
  }
  function draw() {
    for (const [shape, { geometry, parts }] of Object.entries(shapes)) {
      const shadow = shape === "shadow";
      const material = shadow
        ? bobstShadowMaterial()
        : bobstColoredSurface({ roughness: shape === "fabric" ? 0.94 : 0.63 });
      const mesh = new THREE.InstancedMesh(geometry, material, parts.length);
      mesh.name = shadow
        ? "Bobst furniture contact shadows"
        : `Bobst furniture (${shape})`;
      parts.forEach(({ matrix, color }, i) => {
        mesh.setMatrixAt(i, matrix);
        if (color) mesh.setColorAt(i, new THREE.Color(color));
      });
      root.add(mesh);
    }
  }
  return { placeAt, draw };
}

function solid(obstacles, x, z, width, depth, height, yaw = 0) {
  const min = new THREE.Vector3(-width / 2, 0, -depth / 2);
  const max = new THREE.Vector3(width / 2, height, depth / 2);
  const transform = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, 0, z);
  obstacles.push(new THREE.Box3(min, max).applyMatrix4(transform));
}

function loungeChair(batch, obstacles, x, z, yaw, color, compact) {
  const place = batch.placeAt(x, z, yaw);
  const width = compact ? 0.68 : 0.89;
  const depth = compact ? 0.61 : 0.78;
  const seat = compact ? 0.47 : 0.432;
  const shell = new THREE.Color(color).multiplyScalar(0.79);
  place("shadow", 0, 0.008, -0.025, width + 0.54, 1, depth + 0.42);
  for (const side of [-1, 1]) {
    const rail = side * width * 0.36;
    place("box", rail, 0.023, 0.01, 0.027, 0.033, depth * 0.9, leg);
    place(
      "box",
      rail,
      seat / 2,
      depth * 0.31,
      0.027,
      seat - 0.01,
      0.035,
      leg,
      -0.11,
    );
    place(
      "box",
      rail,
      seat / 2,
      -depth * 0.32,
      0.027,
      seat - 0.01,
      0.035,
      leg,
      0.17,
    );
    if (!compact)
      place(
        "fabric",
        side * width * 0.465,
        0.575,
        -0.055,
        0.113,
        0.235,
        depth * 0.71,
        shell,
        -0.11,
      );
  }
  place("fabric", 0, seat - 0.03, 0, width, 0.15, depth, shell, 0.08);
  place(
    "fabric",
    0,
    seat + 0.03,
    0.02,
    width * 0.87,
    0.13,
    depth * 0.86,
    color,
    0.08,
  );
  place(
    "fabric",
    0,
    seat + 0.26,
    -depth * 0.39,
    width * 0.97,
    0.48,
    0.16,
    shell,
    -0.22,
  );
  place(
    "fabric",
    0,
    seat + 0.263,
    -depth * 0.28,
    width * 0.84,
    0.42,
    0.11,
    color,
    -0.22,
  );
  solid(obstacles, x, z, width + 0.05, depth + 0.12, seat + 0.52, yaw);
}

function loungeTable(batch, obstacles, x, z, yaw, group) {
  const place = batch.placeAt(x, z, yaw);
  const width = group % 3 === 0 ? 1.55 : 1.16;
  const depth = 1.04;
  const top = group % 4 === 0 ? 0.66 : 0.73;
  place("shadow", 0, 0.009, 0, width + 0.34, 1, depth + 0.4);
  place("round", 0, 0.022, 0, 0.48, 0.04, 0.48, "#b3a896");
  place("round", 0, top / 2, 0, 0.071, top - 0.02, 0.071, "#b6ab94");
  place("round", 0, top, 0, width, 0.061, depth, group % 3 ? cream : "#c3b6a1");
  if (group % 3 === 0) {
    place("box", -0.16, top + 0.052, 0.1, 0.36, 0.033, 0.235, "#a59b84");
    place(
      "box",
      -0.16,
      top + 0.161,
      -0.021,
      0.36,
      0.011,
      0.241,
      "#303442",
      -1.29,
    );
    place(
      "box",
      -0.16,
      top + 0.162,
      -0.014,
      0.326,
      0.005,
      0.196,
      "#7890a1",
      -1.29,
    );
  } else {
    place(
      "box",
      0.13,
      top + 0.053,
      -0.13,
      0.26,
      0.038,
      0.187,
      group % 2 ? "#895d48" : "#697b6b",
    );
    place("box", 0.13, top + 0.05, -0.123, 0.246, 0.025, 0.184, "#e2d6bf");
    place("round", -0.19, top + 0.093, 0.14, 0.083, 0.123, 0.083, "#ded4c7");
    place("round", -0.19, top + 0.158, 0.14, 0.083, 0.013, 0.083, "#66605a");
  }
  solid(obstacles, x, z, width, depth, top + 0.04, yaw);
}

function lobbyFurniture(batch, obstacles, entryX, entryZ) {
  for (const offset of [5.5, 7.15, 8.8]) {
    const x = entryX + offset;
    const z = entryZ + 4.6;
    const place = batch.placeAt(x, z, 0);
    place("shadow", 0, 0.008, 0, 0.73, 1, 1.58);
    place("box", 0, 0.44, 0, 0.35, 0.88, 1.2, "#5a5650");
    place("fabric", 0, 0.903, 0, 0.41, 0.105, 1.26, "#898376");
    place("fabric", 0, 0.975, -0.39, 0.19, 0.048, 0.24, "#3a3c41");
    place("box", 0, 1.001, -0.35, 0.074, 0.008, 0.033, "#a4baad");
    solid(obstacles, x, z, 0.42, 1.26, 1.02);
  }
  const center = entryX + 14.9;
  const back = entryZ + 5.7;
  const place = batch.placeAt(center, back, 0);
  place("shadow", 0, 0.008, 0, 4.35, 1, 1.66);
  place("box", 0, 0.54, 0, 3.76, 1.07, 0.9, "#624633");
  place("fabric", 0, 1.12, 0, 3.97, 0.11, 1.02, "#c3b098");
  for (let i = -8; i <= 8; i++)
    place("box", i * 0.216, 0.54, 0.462, 0.066, 0.98, 0.035, "#795740");
  place("box", -0.88, 1.35, 0.19, 0.57, 0.29, 0.06, "#343637");
  place("box", -0.88, 1.22, 0.19, 0.19, 0.12, 0.14, "#3b3f41");
  solid(obstacles, center, back, 3.97, 1.02, 1.18);
}

export function addBobstFurnishings(root, obstacles, { entryX, entryZ }) {
  const batch = furnishingBatch(root);
  const groups = [
    [-11, -13.1, -0.48, 3],
    [-4.9, -13.5, 0.5, 2],
    [4.8, -13.5, 1.04, 3],
    [11.8, -10.7, 0.23, 3],
    [-11.2, -4.7, 0.83, 3],
    [11.8, -2.2, -0.86, 2],
    [-10.4, 4.3, 0.14, 3],
    [9.5, 6.8, 0.66, 3],
    [-10.3, 12.1, 1.08, 3],
    [-4.8, 14.2, 0.23, 2],
    [5.8, 13.2, -0.52, 3],
    [16.8, 10.3, 1.42, 2],
    [-18.9, 3.6, 0.9, 2],
  ];
  groups.forEach(([x, z, orientation, count], i) => {
    loungeTable(batch, obstacles, x, z, orientation, i);
    const radius = i % 3 === 0 ? 1.37 : 1.24;
    for (let chair = 0; chair < count; chair++) {
      const angle = orientation + chair * ((2 * Math.PI) / count);
      loungeChair(
        batch,
        obstacles,
        x + Math.sin(angle) * radius,
        z + Math.cos(angle) * radius,
        Math.PI + angle + (chair % 2 ? 0.13 : -0.12),
        upholstery[(i * 3 + chair) % upholstery.length],
        i % 4 === 1,
      );
    }
  });
  lobbyFurniture(batch, obstacles, entryX, entryZ);
  batch.draw();
}
