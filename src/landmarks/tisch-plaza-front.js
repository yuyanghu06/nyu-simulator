import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { boxObstacle } from "../prop-obstacle.js";

const finishes = {
  brick: { color: "#8f5e50", roughness: 0.95 },
  brickReturn: { color: "#794436", roughness: 0.95 },
  brickJoint: { color: "#704137", roughness: 0.98 },
  brickPier: { color: "#916150", roughness: 0.95 },
  stone: { color: "#b8ada0", roughness: 0.87 },
  stoneReturn: { color: "#8a8277", roughness: 0.9 },
  metal: { color: "#2d3433", roughness: 0.55, metalness: 0.28 },
  mullion: { color: "#817d6d", roughness: 0.42, metalness: 0.28 },
  mintJoint: { color: "#7d9a9c", roughness: 0.56 },
  enamel: { color: "#e3ddd0", roughness: 0.65 },
};

function warmFinish(color, emissive, nightEmission) {
  const material = new THREE.MeshStandardMaterial({
    color,
    emissive,
    emissiveIntensity: 0,
    roughness: 0.72,
  });
  material.userData.nightEmission = nightEmission;
  material.userData.campusBuildingLight = true;
  return material;
}

export function createTischPlazaFront({ frame, elevation }) {
  const root = new THREE.Group();
  root.name = "Tisch Hall courtyard entrance";
  const batches = new Map();
  const entry = { left: 19.8, right: 36.2, center: 28, height: 4.74 };
  // The original ground-floor window trim projects 0.39 m from the red wall.
  // Set the replacement skin just ahead of the trim to cover that entire row.
  const groundFloorFrame = new THREE.Matrix4()
    .makeTranslation(0, 0, -0.335)
    .premultiply(frame);
  const materials = Object.fromEntries(
    Object.entries(finishes).map(([key, finish]) => [
      key,
      new THREE.MeshStandardMaterial(finish),
    ]),
  );
  Object.assign(materials, {
    mint: new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.57,
    }),
    glass: new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.38,
    }),
    lobby: warmFinish("#72563d", "#9c5723", 0.68),
    ceiling: warmFinish("#b88c4c", "#ffb255", 1.5),
  });

  function place(geometry, transform = groundFloorFrame) {
    const positions = geometry.getAttribute("position");
    for (let i = 0; i < positions.count; i++) {
      positions.setY(
        i,
        positions.getY(i) + elevation(positions.getX(i), positions.getZ(i)),
      );
    }
    geometry.computeVertexNormals();
    geometry.applyMatrix4(transform);
    return geometry;
  }

  function add(key, geometry, transform) {
    const plain = geometry.toNonIndexed();
    geometry.dispose();
    plain.deleteAttribute("uv");
    if (!batches.has(key)) batches.set(key, []);
    batches.get(key).push(place(plain, transform));
  }

  function box(key, left, right, bottom, top, front, back, transform) {
    const geometry = new THREE.BoxGeometry(
      right - left,
      top - bottom,
      back - front,
    );
    geometry.translate(
      (left + right) / 2,
      (bottom + top) / 2,
      (front + back) / 2,
    );
    add(key, geometry, transform);
  }

  function pane(key, left, right, bottom, top, z, low, high) {
    const geometry = new THREE.PlaneGeometry(right - left, top - bottom);
    geometry.rotateY(Math.PI);
    geometry.translate((left + right) / 2, (bottom + top) / 2, z);
    const dark = new THREE.Color(low);
    const light = new THREE.Color(high);
    const colors = [];
    const positions = geometry.getAttribute("position");
    for (let i = 0; i < positions.count; i++) {
      colors.push(...(positions.getY(i) > (bottom + top) / 2 ? light : dark));
    }
    geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    add(key, geometry);
  }

  function letters(text, x, y, width, height, z, ink, tracking = 0) {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = Math.round((canvas.width * height) / width);
    const context = canvas.getContext("2d");
    context.font = `600 ${Math.round(canvas.height * 0.8)}px sans-serif`;
    context.fillStyle = ink;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.letterSpacing = `${tracking}px`;
    context.fillText(
      text,
      canvas.width / 2,
      canvas.height / 2,
      canvas.width - 44,
    );
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;

    const geometry = new THREE.PlaneGeometry(width, height);
    geometry.rotateY(Math.PI);
    geometry.translate(x, y, z);
    const material = new THREE.MeshStandardMaterial({
      map,
      alphaTest: 0.36,
      roughness: 0.82,
    });
    const sign = new THREE.Mesh(place(geometry), material);
    sign.name = text;
    root.add(sign);
  }

  // The ground-floor skin covers the old generic window row while keeping the
  // existing red tower above it. The entrance projects only as far as its trim.
  box("brick", 7.2, 48.8, -0.06, 5.12, 37.055, 37.58);
  box("brickReturn", 7.2, 48.8, 4.77, 4.81, 37.042, 37.055);

  const bays = [
    { left: 8.2, right: 12.5 },
    { left: 14.4, right: 18.85, sign: true },
    { left: 37.15, right: 41.6, sign: true },
    { left: 43.5, right: 47.8 },
  ];
  for (const { left, right, sign } of bays) {
    const width = right - left;
    const middle = (left + right) / 2;
    box("brickReturn", left - 0.1, right + 0.1, 0.025, 4.59, 36.992, 37.067);
    box("mintJoint", left, right, 0.06, 4.49, 36.973, 37.012);
    for (let window = 0; window < 3; window++) {
      const start = left + (width * window) / 3 + 0.028;
      const end = left + (width * (window + 1)) / 3 - 0.028;
      pane("mint", start, end, 0.09, 2.92, 36.964, "#95b5b6", "#b5cfd0");
      pane("mint", start, end, 2.96, 4.46, 36.964, "#abc6c9", "#bed5d4");
    }
    if (sign) letters("TISCH HALL", middle, 3.36, 1.22, 0.18, 36.95, "#273d3f");
  }

  // Narrow masonry joints and deeper red piers frame the frosted bays.
  for (const [left, right] of [
    [7.25, 8.09],
    [12.62, 14.28],
    [18.96, 19.62],
    [36.38, 37.04],
    [41.72, 43.38],
    [47.91, 48.74],
  ]) {
    box("brickReturn", left, right, 0.03, 4.63, 37.017, 37.065);
    for (const y of [1.44, 2.91, 4.41]) {
      box("brickJoint", left, right, y, y + 0.027, 37.011, 37.023);
    }
  }

  // Shallow red piers continue through the first two rows of retained windows.
  for (const [left, right] of [
    [7.25, 8.1],
    [12.83, 13.86],
    [18.67, 19.59],
    [35.98, 36.9],
    [41.72, 42.62],
    [47.42, 48.72],
  ]) {
    box("brickPier", left, right, 5.06, 11.14, 36.99, 37.17, frame);
    for (const y of [7.89, 11.02]) {
      box("brickReturn", left, right, y, y + 0.043, 36.98, 37.02, frame);
    }
  }

  box("metal", entry.left, entry.right, 0.045, entry.height, 36.984, 37.08);
  box("stone", entry.left, entry.right, 4.4, entry.height, 36.78, 37.11);
  for (const x of [entry.left, entry.right - 0.37]) {
    box("stoneReturn", x, x + 0.37, 0, 4.4, 36.825, 37.035);
    box("stone", x, x + 0.29, 0, 4.4, 36.795, 36.85);
  }

  // Two door banks and a darker central glazed bay read as one broad lobby.
  const glassBays = [
    [20.24, 25.26, "#333e40", "#859595"],
    [25.27, 30.73, "#232b29", "#475251"],
    [30.74, 35.76, "#343f3f", "#809190"],
  ];
  for (const [left, right, lower, upper] of glassBays) {
    pane("glass", left, right, 0.14, 2.73, 36.971, lower, upper);
    pane("glass", left, right, 2.86, 4.35, 36.971, "#5b5546", "#323d3d");
  }
  for (const x of [20.24, 25.26, 30.74, 35.76]) {
    box("stoneReturn", x - 0.05, x + 0.05, 0.055, 4.39, 36.883, 36.999);
  }
  box("metal", 20.22, 35.78, 2.73, 2.86, 36.876, 36.985);
  box("mullion", 20.24, 35.76, 0.075, 0.15, 36.891, 36.988);

  for (const center of [22.75, 33.25]) {
    box("lobby", center - 2.03, center + 2.03, 3.67, 4.11, 36.954, 36.978);
    box("ceiling", center - 1.86, center + 1.86, 3.76, 3.89, 36.937, 36.967);
    for (const x of [center - 1.27, center, center + 1.27]) {
      box("mullion", x - 0.035, x + 0.035, 0.125, 2.76, 36.888, 36.987);
    }
    for (const x of [center - 0.13, center + 0.13]) {
      box("mullion", x - 0.034, x + 0.034, 0.93, 1.48, 36.835, 36.91);
    }
    box("enamel", center + 0.56, center + 0.8, 1.54, 1.73, 36.949, 36.962);
  }
  for (const x of [27.085, 28.915]) {
    box("mullion", x - 0.028, x + 0.028, 0.14, 4.38, 36.937, 36.978);
  }

  letters(
    "NYU STERN SCHOOL OF BUSINESS",
    entry.center,
    4.95,
    9.9,
    0.36,
    37.029,
    "#f8eee0",
    5,
  );
  letters("40", 19.32, 1.53, 0.57, 0.29, 37.001, "#cabdad");
  letters("40", 36.68, 1.53, 0.57, 0.29, 37.001, "#cabdad");

  for (const [key, geometries] of batches) {
    const merged = mergeGeometries(geometries, false);
    geometries.forEach((geometry) => geometry.dispose());
    const mesh = new THREE.Mesh(merged, materials[key]);
    mesh.name = `Tisch Hall ${key}`;
    root.add(mesh);
  }

  const threshold = new THREE.PlaneGeometry(entry.right - entry.left, 0.19);
  threshold.rotateX(-Math.PI / 2);
  threshold.translate(entry.center, 0.018, 36.902);
  const sill = new THREE.Mesh(place(threshold), materials.stoneReturn);
  sill.name = "Tisch Hall doorway threshold";
  root.add(sill);

  function obstacle(left, right, front, back, height) {
    return boxObstacle(
      {
        min: new THREE.Vector3(left, elevation(left, front) - 0.06, front),
        max: new THREE.Vector3(right, elevation(right, back) + height, back),
      },
      groundFloorFrame,
      { source: "Gould Plaza: Tisch frontage" },
    );
  }
  return {
    root,
    groundMeshes: [sill],
    obstacles: [
      obstacle(7.2, 48.8, 36.95, 37.58, 5.12),
      obstacle(entry.left, entry.left + 0.37, 36.795, 37.05, 4.4),
      obstacle(entry.right - 0.37, entry.right, 36.795, 37.05, 4.4),
    ],
  };
}
