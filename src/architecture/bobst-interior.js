import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import {
  bobstBatch,
  bobstFloorMaterials,
  bobstScreenMaterial,
  bobstSkylightMaterial,
} from "./bobst-materials.js";
import { addBobstFurnishings } from "./bobst-furnishings.js";

const halfRoom = 23;
const rear = 22;
const courtyard = { halfWidth: 16, near: -18.8, far: 13.6 };
const roofHeight = 45;
const firstGallery = 6.4;
const galleryHeight = 4.55;
const metal = "#3c3735";
const brass = "#8b7554";
const stone = "#8c8174";
const oak = "#674937";
const warmLight = "#ffe6b7";

function roomFloor(entryZ) {
  const position = [];
  const normal = [];
  const uv = [];
  const index = [];
  const geometry = new THREE.BufferGeometry();
  function surface(near, far, material, repeat) {
    const offset = position.length / 3;
    for (const [x, z] of [
      [-halfRoom, near],
      [-halfRoom, far],
      [halfRoom, far],
      [halfRoom, near],
    ]) {
      position.push(x, 0, z);
      normal.push(0, 1, 0);
      uv.push(x / repeat, z / repeat);
    }
    geometry.addGroup(index.length, 6, material);
    index.push(offset, offset + 1, offset + 2, offset + 2, offset + 3, offset);
  }
  surface(entryZ - 0.21, -24.7, 0, 1.18);
  surface(-24.7, -24.57, 2, 1);
  surface(-24.57, rear, 1, 0.95);
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(position, 3),
  );
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  const floor = new THREE.Mesh(geometry, bobstFloorMaterials());
  floor.name = "Bobst atrium floor";
  return floor;
}

function face(horizontal, edge, start, end, outward, depth) {
  const angle = horizontal ? 0 : Math.PI / 2;
  const middle = (start + end) / 2;
  const length = end - start;
  function point(along, y, away) {
    const across = edge + away * outward;
    return horizontal ? [along, y, across] : [across, y, along];
  }
  function place(batch, along, y, away, width, height, thickness, color) {
    batch.box(...point(along, y, away), width, height, thickness, angle, color);
  }
  return { angle, start, end, middle, length, depth, place, point };
}

function ring(place, beam, light, along, y, away, width, depth) {
  for (const end of [-1, 1]) {
    const front = away + (end * depth) / 2;
    const side = along + (end * width) / 2;
    place(beam, along, y, front, width + 0.09, 0.095, 0.11, metal);
    place(beam, side, y, away, 0.11, 0.095, depth, metal);
    place(
      light,
      along,
      y - 0.053,
      front,
      width + 0.04,
      0.015,
      0.045,
      warmLight,
    );
    place(light, side, y - 0.053, away, 0.045, 0.015, depth, warmLight);
  }
}

function screens(root, sides, frame, glow) {
  const screenMaterial = bobstScreenMaterial();
  for (const [wallIndex, side] of sides.entries()) {
    const { start, end, middle, length, depth, point, place } = side;
    const bays = Math.round(length / 4.85);
    const bay = length / bays;
    const grilles = [];
    for (let level = 0; level < 8; level++) {
      const y = firstGallery + level * galleryHeight;
      const grilleHeight =
        level === 7 ? roofHeight - y - 0.8 : galleryHeight - 0.54;
      place(frame, middle, y - 0.31, depth / 2, length, 0.64, depth, stone);
      place(frame, middle, y - 0.16, -0.095, length, 0.4, 0.27, "#6a6057");
      place(frame, middle, y + 0.16, -0.09, length, 0.11, 0.23, brass);
      place(frame, middle, y + grilleHeight, -0.08, length, 0.11, 0.24, brass);
      place(frame, middle, y + 0.85, 0.08, length, 0.07, 0.14, "#75624b");

      const grille = new THREE.PlaneGeometry(length, grilleHeight);
      const coordinates = grille.getAttribute("uv");
      for (let i = 0; i < coordinates.count; i++)
        coordinates.setX(
          i,
          coordinates.getX(i) * (length / 11.6) +
            wallIndex * 0.31 +
            level * 0.12,
        );
      grille.rotateY(side.angle);
      grille.translate(...point(middle, y + grilleHeight / 2 + 0.13, 0));
      grilles.push(grille);

      place(
        frame,
        middle,
        y + grilleHeight / 2,
        depth - 0.27,
        length,
        grilleHeight + 0.3,
        0.5,
        level % 3 === 0 ? "#5d5148" : "#493e35",
      );
      for (let opening = 0; opening < bays; opening++) {
        const left = start + opening * bay;
        const center = left + bay / 2;
        const lightY = y + grilleHeight - 0.36;
        const interiorY = y + 1.6;
        place(
          frame,
          left + 0.05,
          y + grilleHeight / 2,
          0.035,
          0.09,
          grilleHeight,
          0.16,
          brass,
        );
        place(
          frame,
          center,
          y + 1.56,
          depth - 0.58,
          bay - 0.32,
          2.2,
          0.15,
          "#44392f",
        );
        for (const offset of [-1, 1]) {
          place(
            frame,
            center + (offset * bay) / 4,
            interiorY,
            depth - 0.67,
            bay / 2 - 0.28,
            1.74,
            0.09,
            level % 2 ? "#887052" : "#755f47",
          );
        }
        place(
          glow,
          center,
          y + 2.57,
          depth - 0.73,
          bay - 0.6,
          0.13,
          0.05,
          "#e9c28f",
        );
        place(
          glow,
          center,
          y + 0.39,
          depth - 0.54,
          bay - 0.5,
          0.06,
          0.045,
          "#ddbd8f",
        );
        if (opening % 2 || wallIndex % 2)
          ring(
            place,
            frame,
            glow,
            center,
            lightY,
            Math.min(2.1, depth / 2),
            Math.min(2.2, bay - 0.46),
            1.52,
          );
        else
          place(glow, center, lightY, 1.48, bay - 0.9, 0.065, 0.105, warmLight);
      }
      place(
        frame,
        end - 0.05,
        y + grilleHeight / 2,
        0.03,
        0.09,
        grilleHeight,
        0.15,
        brass,
      );
    }
    const panels = new THREE.Mesh(mergeGeometries(grilles), screenMaterial);
    panels.name = "Perforated bronze atrium screens";
    root.add(panels);
  }
}

function skylight(root, frame) {
  const { halfWidth, near, far } = courtyard;
  const width = halfWidth * 2;
  const length = far - near;
  const center = (near + far) / 2;
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(width, length),
    bobstSkylightMaterial(),
  );
  glass.name = "Bobst blue gridded skylight";
  glass.rotation.x = -Math.PI / 2;
  glass.position.set(0, roofHeight, center);
  root.add(glass);
  const panes = 16;
  for (let line = 0; line <= panes; line++) {
    const major = line % 4 === 0;
    const thickness = major ? 0.17 : 0.044;
    const y = roofHeight - (major ? 0.12 : 0.055);
    const x = width * (line / panes - 0.5);
    const z = near + (line * length) / panes;
    frame.box(
      x,
      y,
      center,
      thickness,
      major ? 0.22 : 0.07,
      length,
      0,
      "#3a4a59",
    );
    frame.box(0, y, z, width, major ? 0.22 : 0.07, thickness, 0, "#3a4a59");
  }
  for (const side of [-1, 1]) {
    const edge = center + (side * length) / 2;
    frame.box(
      side * halfWidth,
      roofHeight - 0.42,
      center,
      0.5,
      0.69,
      length + 0.45,
      0,
      "#544e48",
    );
    frame.box(0, roofHeight - 0.42, edge, width, 0.69, 0.5, 0, "#544e48");
  }
}

function galleryEnclosure(frame, entryZ) {
  const { halfWidth, near, far } = courtyard;
  const ceilingBottom = 5.43;
  const height = roofHeight - ceilingBottom;
  const y = ceilingBottom + height / 2;
  const gray = "#4a4038";
  const length = rear - entryZ;
  const middle = (entryZ + rear) / 2;
  const wing = halfRoom - halfWidth;
  const roof = roofHeight - 0.09;
  for (const side of [-1, 1]) {
    frame.box(side * halfRoom, y, middle, 0.18, height, length, 0, gray);
    const x = side * (halfRoom - wing / 2);
    frame.box(x, roof, middle, wing, 0.18, length, 0, gray);
  }
  for (const [edge, border] of [
    [entryZ + 0.12, near],
    [rear, far],
  ]) {
    const depth = Math.abs(edge - border);
    const z = (edge + border) / 2;
    frame.box(0, y, edge, halfRoom * 2, height, 0.18, 0, gray);
    frame.box(0, roof, z, halfWidth * 2, 0.18, depth, 0, gray);
  }
}

function groundLevel(root, sides, entryZ, frame, glow, obstacles) {
  const globes = [];
  for (const [i, side] of sides.entries()) {
    const { start, middle, length, depth, place, point } = side;
    const bays = Math.round(length / 5.2);
    const bay = length / bays;
    place(frame, middle, 5.72, depth / 2, length, 0.5, depth, "#5e5348");
    place(frame, middle, 5.5, -0.13, length, 0.38, 0.38, "#453b34");
    place(glow, middle, 5.28, -0.19, length - 0.7, 0.04, 0.09, warmLight);

    for (let j = 0; j < bays; j++) {
      const along = start + bay * (j + 0.5);
      const xz = point(along - bay * 0.48, 2.7, 0.78);
      if (j > 0 && (i % 2 || j !== Math.floor(bays / 2))) {
        const color = j % 3 === 0 ? stone : "#494039";
        const post = 0.68;
        place(frame, along - bay * 0.48, 2.8, 0.78, post, 5.6, post, color);
        place(
          frame,
          along - bay * 0.48,
          0.19,
          0.78,
          post + 0.075,
          0.38,
          post + 0.075,
          "#393632",
        );
        const center = new THREE.Vector3(...xz);
        obstacles.push(
          new THREE.Box3().setFromCenterAndSize(
            center,
            new THREE.Vector3(post + 0.075, 5.6, post + 0.075),
          ),
        );
      }
      if (i !== 2) {
        const pane =
          i === 0
            ? j % 2
              ? "#51372b"
              : oak
            : j % 3 === 0
              ? "#3c393d"
              : "#263342";
        place(frame, along, 2.77, depth - 0.18, bay + 0.04, 5.56, 0.36, pane);
        place(
          frame,
          along,
          0.2,
          depth - 0.37,
          bay + 0.04,
          0.4,
          0.16,
          "#3f362f",
        );
        for (const sideSign of [-1, 1])
          place(
            frame,
            along + (sideSign * bay) / 2,
            2.72,
            depth - 0.37,
            0.11,
            5.46,
            0.09,
            metal,
          );
      }

      if (i % 2) {
        for (const offset of [-0.84, 0, 0.81]) {
          const away = Math.min(depth - 0.75, 2.5 + offset * 1.47);
          const height = 4.32 - 0.28 * (offset + 0.5) - 0.13 * (j % 2);
          place(
            frame,
            along + offset,
            (height + 5.52) / 2,
            away,
            0.025,
            5.52 - height,
            0.025,
            brass,
          );
          globes.push(point(along + offset, height, away));
        }
      } else {
        ring(
          place,
          frame,
          glow,
          along,
          5.41,
          Math.min(2.6, depth / 2),
          2.07,
          1.63,
        );
        if (depth > 7)
          ring(place, frame, glow, along, 5.41, depth - 2.17, 1.95, 1.65);
      }
    }
  }
  const material = new THREE.MeshBasicMaterial({
    color: warmLight,
    toneMapped: false,
    fog: false,
  });
  const globesMesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.175, 12, 8),
    material,
    globes.length,
  );
  globesMesh.name = "Bobst suspended globe lights";
  const matrix = new THREE.Matrix4();
  globes.forEach(([x, y, z], index) =>
    globesMesh.setMatrixAt(index, matrix.makeTranslation(x, y, z)),
  );
  root.add(globesMesh);

  const { halfWidth, near, far } = courtyard;
  function perimeterWall(x, z, width, depth, color, draw = true) {
    const height = 5.6;
    if (draw) {
      frame.box(x, height / 2, z, width, height, depth, 0, color);
      frame.box(x, 0.15, z, width + 0.05, 0.3, depth + 0.05, 0, metal);
    }
    const size = new THREE.Vector3(width + 0.05, height, depth + 0.05);
    obstacles.push(
      new THREE.Box3().setFromCenterAndSize(
        new THREE.Vector3(x, height / 2, z),
        size,
      ),
    );
  }
  // Join the side gallery walls to the lobby and back walls in all four corners.
  for (const side of [-1, 1]) {
    const x = side * (halfRoom - 0.1);
    perimeterWall(x, (entryZ + near) / 2, 0.22, near - entryZ, oak);
    perimeterWall(x, (near + far) / 2, 0.74, far - near, metal, false);
    perimeterWall(x, (far + rear) / 2, 0.22, rear - far, "#4e4a43");
    perimeterWall(
      (side * (halfRoom + halfWidth)) / 2,
      rear - 0.1,
      halfRoom - halfWidth,
      0.22,
      oak,
    );
  }
  perimeterWall(0, rear - 0.27, halfWidth * 2, 0.42, metal, false);
  frame.box(0, 4.68, entryZ + 0.2, halfRoom * 2, 1.75, 0.38, 0, "#453f38");
  frame.box(0, 5.79, entryZ + 0.9, halfRoom * 2, 0.33, 1.42, 0, "#53473d");
}

export function createBobstInterior({ entryX, entryZ }) {
  const root = new THREE.Group();
  root.name = "Bobst Library atrium";
  const floor = roomFloor(entryZ);
  root.add(floor);
  const obstacles = [];
  const frame = bobstBatch("Bobst stone, bronze and balcony structures");
  const glow = bobstBatch("Bobst warm ceiling and gallery lamps", {
    glow: true,
  });
  const { halfWidth, near, far } = courtyard;
  const sides = [
    face(true, far, -halfWidth, halfWidth, 1, rear - far),
    face(false, -halfWidth, near, far, -1, halfRoom - halfWidth),
    face(true, near, -halfWidth, halfWidth, -1, near - entryZ),
    face(false, halfWidth, near, far, 1, halfRoom - halfWidth),
  ];
  screens(root, sides, frame, glow);
  skylight(root, frame);
  galleryEnclosure(frame, entryZ);
  groundLevel(root, sides, entryZ, frame, glow, obstacles);
  for (const z of [near - (near - entryZ) / 2, far + (rear - far) / 2]) {
    const depth = z < near ? near - entryZ : rear - far;
    for (const side of [-1, 1])
      frame.box(
        (side * (halfRoom + halfWidth)) / 2,
        5.7,
        z,
        halfRoom - halfWidth,
        0.5,
        depth,
        0,
        "#5e5348",
      );
  }
  addBobstFurnishings(root, obstacles, { entryX, entryZ });
  frame.addTo(root);
  glow.addTo(root);
  return { root, floor, obstacles };
}
