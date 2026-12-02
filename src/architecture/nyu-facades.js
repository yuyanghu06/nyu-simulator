import * as THREE from "three";
import { boxObstacle } from "../prop-obstacle.js";
import {
  collectFacadeTriangles,
  createTrimBatch,
  findFacadePatches,
  placeOnFace,
} from "./nyu-trim.js";
import {
  addBobstPavement,
  bobstDoorLeafWidth,
  buildBobstVestibule,
  createEntranceLettering,
} from "./park-side-entries.js";

const bobstBronze = "#413b37";
const liptonSash = "#2d3433";
const liptonLimestone = "#c2b39d";

function widthOf(face) {
  return face.right - face.left;
}

function centerOf(face) {
  return (face.left + face.right) / 2;
}

function framedPane(batch, face, color, sashSize, midRails) {
  const place = placeOnFace(batch, face);
  const width = widthOf(face);
  const height = face.top - face.bottom;
  const u = centerOf(face);
  const y = (face.top + face.bottom) / 2;
  for (const side of [-1, 1]) {
    place(
      u + (side * (width - sashSize)) / 2,
      y,
      0.018,
      sashSize,
      height,
      0.045,
      color,
    );
    place(
      u,
      y + (side * (height - sashSize)) / 2,
      0.018,
      width,
      sashSize,
      0.045,
      color,
    );
  }
  if (width > 0.63) place(u, y, 0.018, sashSize * 0.65, height, 0.04, color);
  for (const fraction of midRails)
    place(
      u,
      face.bottom + height * fraction,
      0.018,
      width,
      sashSize * 0.65,
      0.04,
      color,
    );
}

function isOutsideBobst(face) {
  return (
    face.distance > 15 &&
    Math.max(Math.abs(face.normal.x), Math.abs(face.normal.z)) > 0.99
  );
}

function lineIntervals(face, y) {
  const intervals = [];
  for (const { points } of face.faces) {
    const intersections = [];
    for (let i = 0; i < 3; i++) {
      const a = points[i];
      const b = points[(i + 1) % 3];
      if (a.y <= y === b.y <= y) continue;
      const t = (y - a.y) / (b.y - a.y);
      intersections.push(
        a.dot(face.tangent) * (1 - t) + b.dot(face.tangent) * t,
      );
    }
    if (intersections.length === 2)
      intervals.push(intersections.sort((a, b) => a - b));
  }
  intervals.sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const interval of intervals) {
    const previous = merged.at(-1);
    if (previous && interval[0] <= previous[1] + 0.006)
      previous[1] = Math.max(previous[1], interval[1]);
    else merged.push(interval);
  }
  return merged;
}

function bobstJoints(batch, masonry) {
  let joints = 0;
  for (const face of masonry) {
    if (!isOutsideBobst(face) || widthOf(face) < 0.6) continue;
    const place = placeOnFace(batch, face);
    const jointColor = face.color.clone().multiplyScalar(0.83);
    // Only draw scoring along real stone, including the narrow sandstone piers.
    for (let y = 0.74; y < face.top - 0.06; y += 0.73) {
      for (const [left, right] of lineIntervals(face, y)) {
        if (right - left < 0.18) continue;
        place(
          (left + right) / 2,
          y,
          0.006,
          right - left - 0.015,
          0.012,
          0.014,
          jointColor,
        );
        joints++;
      }
    }
  }
  return joints;
}

function bobstBase(batch, stoneFaces, entryFaces, openBay) {
  // Extend the original 2.688 m-high source walls below the lowest rendered
  // ground. A shallow backing follows the exterior and leaves the lobby open.
  const base = -1.565;
  const backing = (x, z, width, depth) =>
    batch.box(x, base / 2, z, width, -base + 0.05, depth, 0, "#72423c");
  const opening = -centerOf(openBay);
  const halfGap = bobstDoorLeafWidth;
  const left = opening - halfGap;
  const right = opening + halfGap;
  backing(-16.03, 0, 0.5, 35.7);
  backing(16.03, 0, 0.5, 35.7);
  backing(0, 17.6, 32.56, 0.5);
  backing((left - 16.28) / 2, -17.6, left + 16.28, 0.5);
  backing((right + 16.28) / 2, -17.6, 16.28 - right, 0.5);
  for (const face of stoneFaces) {
    if (face.bottom > 0.05) continue;
    const place = placeOnFace(batch, face);
    for (const [left, right] of lineIntervals(face, 0.025)) {
      if (right - left < 0.09) continue;
      const width = right - left;
      const outside = isOutsideBobst(face);
      // Short side faces turn back toward the recessed glass. They need their
      // own thin continuation rather than a thick wall across the arcade bay.
      const reveal = Math.abs(face.normal.x) > 0.99 ? 18.13 : 16.58;
      if (
        !outside &&
        ![left, right].every((u) => Math.abs(Math.abs(u) - reveal) < 0.26)
      )
        continue;
      place(
        (left + right) / 2,
        base / 2,
        outside ? -0.245 : -0.052,
        width,
        -base + 0.02,
        outside ? 0.5 : 0.11,
        face.color,
      );
      if (!outside) continue;
      for (const y of [-0.66, -1.25]) {
        place(
          (left + right) / 2,
          y,
          0.006,
          width - 0.012,
          0.012,
          0.014,
          face.color.clone().multiplyScalar(0.85),
        );
      }
    }
  }
  for (const face of entryFaces) {
    if (!isOutsideBobst(face)) continue;
    const place = placeOnFace(batch, face);
    // The entrance glazing remains visibly set back behind the sandstone piers.
    // Fill the narrow threshold edges where the two source materials meet.
    const center = centerOf(face);
    const ranges =
      face === openBay
        ? [
            [face.left - 0.04, center - halfGap],
            [center + halfGap, face.right + 0.04],
          ]
        : [[face.left - 0.04, face.right + 0.04]];
    for (const [left, right] of ranges)
      place(
        (left + right) / 2,
        base / 2,
        -0.036,
        right - left,
        -base + 0.02,
        0.1,
        face.color,
      );
  }
}

function addBobstPlaque(root, batch, masonry, entryFaces) {
  const bays = entryFaces.map(centerOf).sort((left, right) => left - right);
  const middle = Math.floor(bays.length / 2);
  if (bays.length < 2) return;
  const center = (bays[middle - 1] + bays[middle]) / 2;
  const wall = masonry.find(
    (face) =>
      face.normal.z < -0.99 &&
      face.bottom < 0.05 &&
      face.distance > entryFaces[0].distance + 0.35 &&
      lineIntervals(face, 0.12).some(
        ([left, right]) => left < center - 0.44 && right > center + 0.44,
      ),
  );
  if (!wall) return;
  const y = -0.14;
  const width = 0.84;
  const height = 0.295;
  placeOnFace(batch, wall)(center, y, 0.015, width, height, 0.04, "#4e5552");
  const lettering = createEntranceLettering(
    "Elmer Holmes Bobst Library entrance plaque",
    width,
    height,
    ["ELMER HOLMES BOBST LIBRARY", "NEW YORK UNIVERSITY"],
    "#dbceab",
  );
  lettering.position
    .copy(wall.tangent)
    .multiplyScalar(center)
    .addScaledVector(wall.normal, wall.distance + 0.037);
  lettering.position.y = y;
  lettering.rotation.y = Math.atan2(wall.normal.x, wall.normal.z);
  root.add(lettering);
}

function enhanceBobst(root, batch, triangles) {
  const masonry = findFacadePatches(
    triangles.filter((face) => face.role === "stone"),
  );
  const entries = findFacadePatches(
    triangles.filter((face) => face.role === "entry"),
  ).filter(
    (face) => face.bottom < 0.05 && face.top <= 3.48 && widthOf(face) > 0.85,
  );
  const panes = findFacadePatches(
    triangles.filter((face) => face.role === "window"),
  ).filter(
    (face) =>
      isOutsideBobst(face) &&
      widthOf(face) > 0.3 &&
      face.top - face.bottom > 0.45,
  );
  const parkBays = entries
    .filter((face) => isOutsideBobst(face) && face.normal.z < -0.99)
    .sort((a, b) => centerOf(b) - centerOf(a));
  const [openBay] = parkBays;
  root.userData.openBay = {
    x: -centerOf(openBay) * root.scale.x,
    z: -openBay.distance * root.scale.z,
    halfWidth: bobstDoorLeafWidth * root.scale.x,
  };
  const joints = bobstJoints(batch, masonry);
  bobstBase(batch, masonry, entries, openBay);
  addBobstPavement(root, masonry);
  for (const face of panes) {
    const height = face.top - face.bottom;
    framedPane(
      batch,
      face,
      bobstBronze,
      0.041,
      height > 2.6 ? [0.32, 0.66] : [],
    );
  }
  for (const face of parkBays)
    buildBobstVestibule(batch, face, face === openBay);
  addBobstPlaque(root, batch, masonry, parkBays);
  return {
    windows: panes.length,
    stoneJoints: joints,
    entryBays: parkBays.length,
  };
}

function supportedPane(face, masonry) {
  const point = face.tangent
    .clone()
    .multiplyScalar(centerOf(face))
    .addScaledVector(face.normal, face.distance);
  point.y = (face.bottom + face.top) / 2;
  for (const wall of masonry) {
    if (Math.abs(face.normal.dot(wall.normal)) < 0.995) continue;
    const gap =
      (wall.normal.dot(point) - wall.distance) / wall.normal.dot(face.normal);
    // Existing Lipton glass blocks project just over 0.25 m from brick. Their
    // inward-facing back planes cannot satisfy this signed support check.
    if (gap < 0.18 || gap > 0.42) continue;
    if (
      wall.shape.containsPoint(point.clone().addScaledVector(face.normal, -gap))
    )
      return true;
  }
  return false;
}

function liptonPortals(batch, face, panes) {
  const place = placeOnFace(batch, face);
  const center = centerOf(face);
  const base = 0.15;
  place(
    center,
    base + 0.14,
    0.05,
    widthOf(face) - 0.17,
    0.27,
    0.17,
    liptonLimestone,
  );
  place(center, 6.62, 0.15, widthOf(face) - 0.17, 0.36, 0.35, liptonLimestone);
  place(center, 6.87, 0.18, widthOf(face) - 0.17, 0.11, 0.42, "#d5c5ab");
  const groundPanes = panes.filter(
    (pane) =>
      pane.bottom < 1.3 &&
      pane.normal.dot(face.normal) > 0.999 &&
      Math.abs(pane.distance - face.distance - 0.26) < 0.075,
  );
  for (const offset of [-5.36, 5.36]) {
    const target = center + offset;
    const pane = groundPanes.reduce(
      (best, next) =>
        !best ||
        Math.abs(centerOf(next) - target) < Math.abs(centerOf(best) - target)
          ? next
          : best,
      null,
    );
    const u = pane ? centerOf(pane) : target;
    const depth = pane ? pane.distance - face.distance : 0;
    // The original first-floor pane stays behind the fitted entry glazing.
    place(u, base + 1.24, depth + 0.032, 1.6, 2.46, 0.065, "#2e3130");
    place(u, base + 2.57, depth + 0.13, 2.16, 0.23, 0.29, liptonLimestone);
    place(u, base + 2.74, depth + 0.17, 2.34, 0.13, 0.38, "#d5c5ab");
    for (const x of [u - 0.88, u + 0.88])
      place(x, base + 1.24, depth + 0.13, 0.23, 2.46, 0.28, liptonLimestone);
    place(u, base + 1.22, depth + 0.073, 0.05, 2.32, 0.055, "#74675b");
    for (const side of [-1, 1])
      place(
        u + side * 0.1,
        base + 1.08,
        depth + 0.09,
        0.025,
        0.24,
        0.068,
        "#ad9478",
      );

    // Stepped radial brickwork gives the real twin arch heads a distinct silhouette.
    const archY = base + 2.75;
    for (let row = 0; row < 14; row++) {
      const dy = (row + 0.5) * 0.072;
      const outer = Math.sqrt(Math.max(0, 1.12 ** 2 - dy ** 2));
      const inner = Math.sqrt(Math.max(0, 0.88 ** 2 - dy ** 2));
      const segmentWidth = outer - inner;
      place(
        u + (outer + inner) / 2,
        archY + dy,
        depth + 0.085,
        segmentWidth,
        0.073,
        0.18,
        "#9a6554",
      );
      place(
        u - (outer + inner) / 2,
        archY + dy,
        depth + 0.085,
        segmentWidth,
        0.073,
        0.18,
        "#9a6554",
      );
      if (inner > 0.06)
        place(u, archY + dy, depth + 0.027, inner * 2, 0.073, 0.055, "#63483d");
    }
    place(u, 4.45, 0.43, 0.074, 1.62, 0.072, "#615b56");
    place(u + 0.43, 4.33, 0.44, 0.9, 1.08, 0.043, "#633789");
  }
}

function enhanceLipton(batch, triangles) {
  const masonry = triangles.filter((face) => face.role === "stone");
  const panes = findFacadePatches(
    triangles.filter((face) => face.role === "window"),
  ).filter(
    (face) =>
      widthOf(face) > 0.6 &&
      face.top - face.bottom > 0.7 &&
      supportedPane(face, masonry),
  );
  for (const face of panes) {
    // The dark divided lights are a hallmark of the West frontage.
    framedPane(batch, face, liptonSash, 0.052, [0.53]);
    const p = placeOnFace(batch, face);
    p(
      centerOf(face),
      face.bottom - 0.025,
      0.027,
      widthOf(face) + 0.15,
      0.071,
      0.16,
      "#9d856e",
    );
  }
  const streetPanels = findFacadePatches(masonry)
    .filter(
      (face) =>
        face.normal.x < -0.8 && face.normal.z < -0.48 && face.bottom < 0.2,
    )
    .sort((a, b) => b.area - a.area);
  const front = streetPanels[0];
  if (!front) return { windows: panes.length, entryBays: 0 };
  const neighbors = streetPanels.filter(
    (face) =>
      Math.abs(face.distance - front.distance) < 0.09 &&
      face.normal.dot(front.normal) > 0.9999 &&
      widthOf(face) > 5,
  );
  const left = Math.min(...neighbors.map((face) => face.left));
  const right = Math.max(...neighbors.map((face) => face.right));
  if (right - left < 21) return { windows: panes.length, entryBays: 0 };
  // Source wall faces point inward. This side faces Washington Square West.
  const outside = {
    ...front,
    normal: front.normal.clone().negate(),
    tangent: front.tangent.clone().negate(),
    distance: -front.distance,
    left: -right,
    right: -left,
  };
  liptonPortals(batch, outside, panes);
  return { windows: panes.length, entryBays: 2 };
}

/** Add original facade detail to existing map-aligned landmarks. */
export function enhanceNyuFacade(root, id) {
  if (root.userData.nyuFacade) return root;
  const bobst = id === "bobst-library";
  if (!bobst && id !== "lipton-hall") return root;
  const triangles = collectFacadeTriangles(root, (color, material) => {
    if (bobst) {
      if (material.name === "Material_25") return "window";
      if (material.name === "Material_81") return "entry";
      if (material.name === "Material_24" || material.name === "Material_83")
        return "stone";
      return null;
    }
    if (
      Math.abs(color.r - 0.13287) < 0.0002 &&
      Math.abs(color.b - 0.18447) < 0.0002
    )
      return "window";
    if (color.r > 0.27 && color.r > color.g * 1.8) return "stone";
    return null;
  });
  const facadeObstacles = [];
  const unitBox = new THREE.Box3(
    new THREE.Vector3(-0.5, -0.5, -0.5),
    new THREE.Vector3(0.5, 0.5, 0.5),
  );
  const worldTransform = new THREE.Matrix4();
  const recordBox = bobst
    ? (transform) => {
        worldTransform.multiplyMatrices(root.matrixWorld, transform);
        const obstacle = boxObstacle(unitBox, worldTransform, { source: id });
        if (obstacle.bottom < 4.8) facadeObstacles.push(obstacle);
      }
    : undefined;
  const detail = createTrimBatch(`${id} fitted facade detail`, recordBox);
  const metrics = bobst
    ? enhanceBobst(root, detail, triangles)
    : enhanceLipton(detail, triangles);
  const mesh = detail.mesh();
  if (mesh) root.add(mesh);
  root.userData.facadeObstacles = facadeObstacles;
  root.userData.nyuFacade = { ...metrics, meshes: mesh ? 1 : 0 };
  return root;
}
