import * as THREE from "three";
import { placeOnFace } from "./nyu-trim.js";

// Close measured gaps between a building wall and its separate sidewalk mesh.
// Footprints, widths and grades use map meters, independent of building scale.
export function createFacadePavement(root, footprint, edges, inset) {
  const locations = footprint.map(([x, z]) => new THREE.Vector2(x, z));
  const sections = locations.map((start, index) => {
    const spec = edges[index];
    if (!spec) return null;
    const end = locations[(index + 1) % locations.length];
    const tangent = end.clone().sub(start).normalize();
    const outward = new THREE.Vector2(tangent.y, -tangent.x);
    const { width, grade } = spec;
    return {
      start,
      tangent,
      grade,
      width,
      innerStart: start.clone().addScaledVector(outward, -inset),
      innerEnd: end.clone().addScaledVector(outward, -inset),
      outerStart: start.clone().addScaledVector(outward, width),
      outerEnd: end.clone().addScaledVector(outward, width),
    };
  });
  const vertices = [];
  const point = new THREE.Vector3();
  function triangle(a, b, c, grade) {
    for (const p of [a, b, c])
      vertices.push(...root.worldToLocal(point.set(p.x, grade, p.y)).toArray());
  }
  for (let i = 0; i < sections.length; i++) {
    const section = sections[i];
    if (!section) continue;
    const { innerStart, innerEnd, outerStart, outerEnd, grade } = section;
    triangle(innerStart, innerEnd, outerEnd, grade);
    triangle(innerStart, outerEnd, outerStart, grade);
    const previous = sections[(i + sections.length - 1) % sections.length];
    if (!previous) continue;
    const turn = previous.tangent.cross(section.tangent);
    if (turn <= 0.02) continue;
    const cornerGrade = Math.min(previous.grade, grade);
    const delta = section.outerStart.clone().sub(previous.outerEnd);
    const distance = delta.cross(section.tangent) / turn;
    const corner = previous.outerEnd
      .clone()
      .addScaledVector(previous.tangent, distance);
    if (
      corner.distanceTo(section.start) >
      1.4 * Math.hypot(previous.width, section.width)
    ) {
      triangle(
        section.start,
        section.outerStart,
        previous.outerEnd,
        cornerGrade,
      );
    } else {
      triangle(section.start, section.outerStart, corner, cornerGrade);
      triangle(section.start, corner, previous.outerEnd, cornerGrade);
    }
  }
  const surface = new THREE.BufferGeometry();
  surface.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(vertices, 3),
  );
  surface.computeVertexNormals();
  const pavement = new THREE.Mesh(
    surface,
    new THREE.MeshStandardMaterial({ color: "#bbb9ab", roughness: 1 }),
  );
  pavement.name = "Mapped_walk_surface";
  return pavement;
}

export function addBobstPavement(root, masonry) {
  const edge = (x, z) =>
    Math.max(
      ...masonry
        .filter(({ normal }) => normal.x * x + normal.z * z > 0.99)
        .map(({ distance }) => distance),
    );
  const west = -edge(-1, 0);
  const east = edge(1, 0);
  const north = -edge(0, -1);
  const south = edge(0, 1);
  if (![west, east, north, south].every(Number.isFinite)) return;
  const footprint = [
    [west, north],
    [east, north],
    [east, south],
    [west, south],
  ].map(([x, z]) => {
    const point = root.localToWorld(new THREE.Vector3(x, 0, z));
    return [point.x, point.z];
  });
  // The retained pavement is at 0.18 m except along the west lane (0.16 m).
  const pavement = createFacadePavement(
    root,
    footprint,
    [
      { width: 1.65, grade: 0.177 },
      { width: 0.95, grade: 0.177 },
      { width: 1.65, grade: 0.177 },
      { width: 0.16, grade: 0.157 },
    ],
    1.02,
  );
  root.add(pavement);
  root.userData.entranceGround = [pavement];
}

export function createEntranceLettering(name, width, height, lines, color) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = Math.max(48, Math.round((height / width) * canvas.width));
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const lineHeight = canvas.height / (lines.length + 0.35);
  lines.forEach((line, index) => {
    ctx.font = `600 ${Math.round(lineHeight * (index === 0 ? 0.8 : 0.64))}px sans-serif`;
    ctx.fillText(
      line,
      canvas.width / 2,
      canvas.height / 2 + (index - (lines.length - 1) / 2) * lineHeight,
      canvas.width * 0.92,
    );
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const lettering = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshStandardMaterial({
      map: texture,
      alphaTest: 0.3,
      roughness: 0.85,
    }),
  );
  lettering.name = name;
  return lettering;
}

export const bobstDoorLeafWidth = 0.56;

export function buildBobstVestibule(batch, face, open = false) {
  const place = placeOnFace(batch, face);
  const width = face.right - face.left;
  const center = (face.left + face.right) / 2;
  const floor = -1.375;
  const doorTop = floor + 1.27;
  const bronze = "#514438";
  const leafWidth = bobstDoorLeafWidth;
  const doorWidth = leafWidth * 2;
  const doorMiddle = (floor + doorTop) / 2;
  const lightWidth = (width - doorWidth) / 2;
  const frame = 0.045;

  // Keep the open bay's sill level with the sidewalk.
  place(
    center,
    floor - (open ? 0.043 : 0.023),
    -0.012,
    width,
    0.075,
    0.21,
    "#8b8277",
  );
  place(
    center,
    floor + (open ? -0.017 : 0.022),
    0.035,
    width,
    0.023,
    0.082,
    bronze,
  );
  const rails = [doorTop, 0.88, 2.0, face.top - frame / 2];
  for (const y of rails) place(center, y, 0.042, width, frame, 0.061, bronze);
  for (const side of [-1, 1]) {
    const edge = center + (side * (width - frame)) / 2;
    place(
      edge,
      (floor + face.top) / 2,
      0.043,
      frame,
      face.top - floor,
      0.069,
      bronze,
    );

    const siderail = center + (side * doorWidth) / 2;
    place(siderail, doorMiddle, 0.059, frame, doorTop - floor, 0.062, bronze);
    const sidelight = center + (side * (doorWidth + lightWidth)) / 2;
    place(
      sidelight,
      doorMiddle,
      0.02,
      lightWidth - frame,
      doorTop - floor - frame,
      0.036,
      "#455758",
    );
    place(
      sidelight,
      floor + 0.162,
      0.042,
      lightWidth - frame,
      0.27,
      0.042,
      "#544b3d",
    );

    if (open) {
      // Swing the two leaves inward, close to their door jambs.
      const hinge = siderail + side * 0.015;
      place(
        hinge,
        doorMiddle,
        -0.24,
        0.037,
        doorTop - floor - frame,
        leafWidth - frame,
        "#465558",
      );
      place(hinge, floor + 0.12, -0.24, 0.047, 0.21, leafWidth, bronze);
      place(
        hinge - side * 0.025,
        floor + 0.62,
        -0.407,
        0.03,
        0.23,
        0.02,
        "#b6a07b",
      );
      place(
        hinge,
        doorMiddle,
        -0.49,
        0.047,
        doorTop - floor - frame,
        0.032,
        bronze,
      );
    } else {
      const leaf = center + (side * leafWidth) / 2;
      place(
        leaf,
        doorMiddle,
        0.04,
        leafWidth - frame,
        doorTop - floor - frame,
        0.037,
        "#39474a",
      );
      place(leaf, floor + 0.12, 0.059, leafWidth - frame, 0.21, 0.049, bronze);
      place(
        center + side * 0.023,
        doorMiddle,
        0.052,
        0.034,
        doorTop - floor,
        0.067,
        bronze,
      );
      place(
        center + side * 0.105,
        floor + 0.62,
        0.091,
        0.019,
        0.23,
        0.032,
        "#b6a07b",
      );
    }

    for (let index = 0; index < rails.length - 1; index++) {
      const bottom = rails[index];
      const top = rails[index + 1];
      const panelCenter = center + (side * width) / 4;
      place(
        panelCenter,
        (bottom + top) / 2,
        0.013,
        width / 2 - frame,
        top - bottom - frame,
        0.028,
        index === 0 ? "#535851" : index === 1 ? "#485659" : "#526366",
      );
    }
  }
  place(
    center,
    (doorTop + face.top) / 2,
    0.043,
    frame,
    face.top - doorTop,
    0.061,
    bronze,
  );
}

export function buildKimmelEntry(localBox, entryU, entryWidth, frontV) {
  const base = 0.18;
  const canopy = 3.58;
  const top = 7.72;
  const left = entryU - entryWidth / 2;
  const bay = entryWidth / 10;
  const surfaces = [];
  function addSurface(u, width, farEdge, height) {
    surfaces.push(
      new THREE.Box3(
        new THREE.Vector3(u - width / 2, base, frontV - farEdge),
        new THREE.Vector3(u + width / 2, height, frontV + 0.06),
      ),
    );
  }
  addSurface(entryU, entryWidth + 0.044, 0.146, top);
  localBox(entryU, 0.018, frontV - 0.034, entryWidth, 0.36, 0.33, "entryBase");
  localBox(entryU, 0.201, frontV - 0.073, entryWidth, 0.055, 0.34, "metal");
  localBox(
    entryU,
    (base + canopy) / 2,
    frontV,
    entryWidth,
    canopy - base,
    0.12,
    "entryGlass",
  );
  localBox(
    entryU,
    (canopy + top) / 2,
    frontV,
    entryWidth,
    top - canopy,
    0.12,
    "glass",
  );
  for (let i = 0; i <= 10; i++) {
    const u = left + i * bay;
    localBox(
      u,
      (canopy + top) / 2,
      frontV - 0.103,
      0.045,
      top - canopy,
      0.092,
      "metal",
    );
    localBox(u, 5.65, frontV - 0.156, 0.121, 0.11, 0.06, "metal");
    localBox(
      u,
      (base + canopy) / 2,
      frontV - 0.103,
      0.044,
      canopy - base,
      0.084,
      "frame",
    );
    if (i < 10) {
      localBox(
        u + bay / 2,
        5.63,
        frontV - 0.075,
        bay - 0.11,
        0.042,
        0.033,
        "entryGlassTrim",
      );
      localBox(
        u + bay / 2,
        3.48,
        frontV - 0.367,
        0.12,
        0.035,
        0.1,
        "soffitLight",
      );
    }
  }
  // The shallow lower canopy has a rolled metal edge and enclosed underside.
  localBox(
    entryU,
    canopy,
    frontV - 0.2,
    entryWidth + 0.09,
    0.23,
    0.42,
    "entryMetal",
  );
  localBox(
    entryU,
    canopy + 0.091,
    frontV - 0.413,
    entryWidth + 0.12,
    0.05,
    0.057,
    "metal",
  );
  localBox(
    entryU,
    canopy - 0.065,
    frontV - 0.431,
    entryWidth + 0.12,
    0.06,
    0.062,
    "frame",
  );
  for (const y of [3.12, 7.57])
    localBox(entryU, y, frontV - 0.1, entryWidth, 0.05, 0.095, "metal");

  for (const u of [entryU - 2.7, entryU + 2.7]) {
    const width = 2.36;
    const doorTop = 2.61;
    const doorMid = (base + doorTop) / 2;
    localBox(
      u,
      doorMid,
      frontV - 0.182,
      width,
      doorTop - base,
      0.124,
      "entryPurple",
    );
    for (const side of [-1, 1]) {
      const center = u + (side * width) / 4;
      localBox(
        center,
        doorMid + 0.13,
        frontV - 0.251,
        width / 2 - 0.16,
        doorTop - base - 0.46,
        0.032,
        "entryPurpleGlass",
      );
      localBox(
        center,
        base + 0.116,
        frontV - 0.249,
        width / 2 - 0.073,
        0.14,
        0.026,
        "entryMetal",
      );
      localBox(
        u + side * 0.11,
        1.22,
        frontV - 0.275,
        0.039,
        0.29,
        0.055,
        "metal",
      );
      localBox(
        u + (side * (width - 0.07)) / 2,
        1.66,
        frontV - 0.237,
        0.07,
        2.95,
        0.095,
        "entryPurple",
      );
    }
    localBox(
      u,
      (doorTop + 3.12) / 2,
      frontV - 0.183,
      width - 0.13,
      0.43,
      0.065,
      "entryGlassTrim",
    );
    localBox(u, doorTop, frontV - 0.25, width, 0.075, 0.081, "entryPurple");
    localBox(u, 3.12, frontV - 0.221, width, 0.072, 0.079, "entryPurple");
    addSurface(u, width, 0.303, 3.16);
  }
  return surfaces;
}
