import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import {
  createSilverCenterModel,
  silverCenterReplacement,
} from "./landmarks/silver-center.js";
import {
  createLeslieElabModel,
  leslieElabReplacement,
} from "./landmarks/leslie-elab.js";
import {
  createKimmelModel,
  removeKimmelGeometry,
  kimmelReplacement,
} from "./landmarks/kimmel.js";
import {
  createGlobalCenterModel,
  removeGlobalCenterGeometry,
  globalCenterReplacement,
} from "./landmarks/global-center.js";
import { removeReplacedBuilding } from "./landmarks/geometry.js";
import { createGouldPlaza } from "./landmarks/gould-plaza.js";
import {
  enhanceCourantAsync,
  enhanceSternAsync,
} from "./landmarks/courant-stern.js";
import { freezeStaticSubtree } from "./landmarks/map-resources.js";
import { createCollision } from "./collision.js";
import { enhanceParkFoliage, createBlockCanopies } from "./foliage.js";
import { buildContextFacades } from "./architecture/context-facades.js";
import { enhanceNyuFacade } from "./architecture/nyu-facades.js";
import { buildCampusEntries } from "./architecture/campus-entries.js";
import {
  colorMappedWalls,
  getFacadeProfile,
} from "./architecture/facade-profiles.js";

export const CAMPUS_BOUNDS = { minX: -290, maxX: 330, minZ: -190, maxZ: 365 };
const url = (name) => `/campus/${name}`;
const json = async (name) => {
  const response = await fetch(url(name));
  if (!response.ok) throw new Error(`Could not load campus ${name}`);
  return response.json();
};

// Keep the imported offline map inside the requested park and surrounding campus.
// Mesh-local coordinates are transformed before testing; original GLBs stay intact.
function clip(root) {
  root.updateMatrixWorld(true);
  const point = new THREE.Vector3();
  root.traverse((mesh) => {
    if (!mesh.isMesh || mesh.isInstancedMesh) return;
    const g = mesh.geometry,
      pos = g.attributes.position,
      index = g.index;
    const kept = [];
    for (let i = 0; i < (index ? index.count : pos.count); i += 3) {
      const ids = [0, 1, 2].map((k) => (index ? index.getX(i + k) : i + k));
      const touches = ids.some((id) => {
        point.fromBufferAttribute(pos, id).applyMatrix4(mesh.matrixWorld);
        return (
          point.x >= CAMPUS_BOUNDS.minX &&
          point.x <= CAMPUS_BOUNDS.maxX &&
          point.z >= CAMPUS_BOUNDS.minZ &&
          point.z <= CAMPUS_BOUNDS.maxZ
        );
      });
      if (touches) kept.push(...ids);
    }
    g.setIndex(kept);
    g.clearGroups();
    g.computeBoundingBox();
    g.computeBoundingSphere();
    if (!kept.length) mesh.visible = false;
  });
}

function archModel(model, placements) {
  const data = placements.washingtonSquareArch.data;
  const box = new THREE.Box3().setFromObject(model),
    center = box.getCenter(new THREE.Vector3());
  const scaled = new THREE.Group(),
    root = new THREE.Group();
  model.position.sub(new THREE.Vector3(center.x, box.min.y, center.z));
  scaled.add(model);
  scaled.scale.setScalar(data.height / (box.max.y - box.min.y));
  root.add(scaled);
  const ring = data.footprint.slice(0, -1);
  root.position.set(
    ring.reduce((n, p) => n + p[0], 0) / ring.length,
    0.68,
    ring.reduce((n, p) => n + p[1], 0) / ring.length,
  );
  root.rotation.y = -Math.atan2(
    ring[1][1] - ring[0][1],
    ring[1][0] - ring[0][0],
  );
  const material = new THREE.MeshStandardMaterial({
    color: "#eee9da",
    roughness: 0.9,
    side: THREE.DoubleSide,
  });
  model.traverse((m) => {
    if (m.isMesh) m.material = material;
  });
  return root;
}

const places = [
  [
    "arch",
    "Washington Square Arch",
    [19, 0.68, -46],
    [27, 0.76, -21],
    "The marble gateway at the north end of Washington Square Park.",
  ],
  [
    "fountain",
    "Washington Square Fountain",
    [-5, 0.76, 30],
    [18, 0.76, 41],
    "The heart of the park: fountain, music and people watching.",
  ],
  [
    "bobst",
    "Bobst Library",
    [10, 3, 154],
    [15, 0.16, 117],
    "NYU’s red sandstone library on Washington Square South.",
  ],
  [
    "kimmel",
    "Kimmel Center",
    [-48, 2, 115],
    [-40, 0.16, 75],
    "Student life and a view across Washington Square Park.",
  ],
  [
    "silver",
    "Silver Center",
    [146, 2, 57],
    [115, 0.16, 49],
    "Arts and Science classrooms on Washington Square East.",
  ],
  [
    "stern",
    "Stern School of Business",
    [88, 3, 186],
    [116, 0.16, 195],
    "The business school, beside Gould Plaza.",
  ],
  [
    "courant",
    "Courant Institute",
    [142, 3, 228],
    [132, 0.16, 204],
    "Mathematics and computer science at Warren Weaver Hall.",
  ],
  [
    "elab",
    "Leslie eLab",
    [180, 2, 148],
    [159, 0.16, 125],
    "NYU’s startup community on Washington Place.",
  ],
  [
    "global",
    "Global Center",
    [-73, 2, 103],
    [-98, 0.16, 61],
    "Academic and spiritual life beside Kimmel.",
  ],
];

export async function loadCampus(scene, onProgress = () => {}) {
  const [tiles, placements, footprints] = await Promise.all([
    json("tiles.json"),
    json("placements.json"),
    json("collision.json"),
  ]);
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const groundMeshes = [],
    roots = new Map();
  const context = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    vertexColors: true,
    roughness: 1,
    side: THREE.DoubleSide,
  });
  const campus = new THREE.Group();
  campus.name = "Washington Square campus";
  scene.add(campus);
  const reports = { contextFacades: {}, nyuFacades: {} };
  const contextTiles = [];
  function add(id, root, isGround = false, castShadow = true) {
    root.name = id;
    root.userData.landmark = id;
    if (isGround)
      root.traverse((m) => {
        if (m.isMesh && m.visible) groundMeshes.push(m);
      });
    root.traverse((m) => {
      if (m.isMesh) {
        m.receiveShadow = true;
        m.castShadow = castShadow;
      }
    });
    freezeStaticSubtree(root, { keepRootDynamic: false });
    campus.add(root);
    roots.set(id, root);
  }
  const jobs = [
    ...tiles.map((t) => ({ id: t.file, path: `tiles/${t.file}`, tile: true })),
    ...[
      "bobst-library",
      "washington-square-arch",
      "courant-institute",
      "stern-school-of-business",
      "lipton-hall",
      "washington-square-fountain",
      "washington-square-trees",
      "courant-garden",
      "streets-parks",
      "park-vegetation",
    ].map((id) => ({ id, path: `${id}.glb` })),
  ];
  let loaded = 0;
  // A small parallel batch keeps asset loading quick without freezing startup.
  async function job(task) {
    let root = (await loader.loadAsync(url(task.path))).scene;
    if (task.tile) {
      root.traverse((m) => {
        if (m.isMesh) m.material = context;
      });
      if (task.id === silverCenterReplacement.tile) {
        add("silver", createSilverCenterModel(root));
        reports.silver = removeReplacedBuilding(root, silverCenterReplacement);
      }
      if (task.id === leslieElabReplacement.tile) {
        add("elab", createLeslieElabModel(root));
        reports.elab = removeReplacedBuilding(root, leslieElabReplacement);
      }
      if (task.id === kimmelReplacement.tile) {
        add("kimmel", createKimmelModel(root));
        reports.kimmel = removeKimmelGeometry(root);
      }
      if (task.id === globalCenterReplacement.tile) {
        add("global", createGlobalCenterModel(root));
        reports.global = removeGlobalCenterGeometry(root);
      }
      clip(root);
      const styleAt = getFacadeProfile(task.id);
      const colorMatches = colorMappedWalls(root, styleAt);
      contextTiles.push({ id: task.id, root, styleAt, colorMatches });
    } else if (task.id === "bobst-library") {
      const placement = placements.bobstLibrary,
        container = new THREE.Group();
      container.add(root);
      container.position.fromArray(placement.position);
      container.scale.fromArray(placement.scale);
      container.rotation.y = placement.rotationY;
      root = container;
    } else if (task.id === "washington-square-arch")
      root = archModel(root, placements);
    else if (task.id === "courant-institute") await enhanceCourantAsync(root);
    else if (task.id === "stern-school-of-business")
      await enhanceSternAsync(root);
    else if (task.id === "streets-parks" || task.id === "park-vegetation")
      clip(root);
    if (task.id === "bobst-library" || task.id === "lipton-hall") {
      enhanceNyuFacade(root, task.id);
      reports.nyuFacades[task.id] = root.userData.nyuFacade;
    }
    if (task.id === "washington-square-trees") {
      const foliage = enhanceParkFoliage(root);
      reports.foliage = foliage.userData;
      add("park-block-canopies", foliage);
    }
    if (task.id === "park-vegetation") {
      const foliage = enhanceParkFoliage(root, { merged: true });
      reports.supplementalFoliage = foliage.userData;
      add("supplemental-block-canopies", foliage);
    }
    if (task.id === "courant-garden") {
      const foliage = enhanceParkFoliage(root);
      reports.courantFoliage = foliage.userData;
      add("courant-block-canopies", foliage);
    }
    add(task.id, root, task.id === "streets-parks");
    loaded++;
    onProgress(loaded / jobs.length);
  }
  for (let i = 0; i < jobs.length; i += 4)
    await Promise.all(jobs.slice(i, i + 4).map(job));
  const plaza = createGouldPlaza();
  const plazaFoliage = createBlockCanopies(plaza.userData.planting.crowns);
  reports.plazaFoliage = plazaFoliage.userData;
  add("plaza-block-canopies", plazaFoliage);
  add("gould-plaza", plaza, true);
  campus.updateMatrixWorld(true);
  // Fountain basin and the two arch piers have walk-around collision. The arch
  // opening deliberately stays open rather than blocking its complete rectangle.
  const fountainBox = new THREE.Box3().setFromObject(
    roots.get("washington-square-fountain"),
  );
  const fountainCenter = fountainBox.getCenter(new THREE.Vector3());
  const basin = Array.from({ length: 24 }, (_, i) => [
    fountainCenter.x + Math.cos((i * Math.PI) / 12) * 11,
    fountainCenter.z + Math.sin((i * Math.PI) / 12) * 11,
  ]);
  footprints.push(basin);
  const archRing = placements.washingtonSquareArch.data.footprint;
  const a = new THREE.Vector2(...archRing[0]),
    b = new THREE.Vector2(...archRing[1]);
  const c = new THREE.Vector2(...archRing[2]),
    d = new THREE.Vector2(...archRing[3]);
  for (const [lo, hi] of [
    [0, 0.22],
    [0.78, 1],
  ])
    footprints.push([
      a.clone().lerp(b, lo).toArray(),
      a.clone().lerp(b, hi).toArray(),
      d.clone().lerp(c, hi).toArray(),
      d.clone().lerp(c, lo).toArray(),
    ]);
  const collision = createCollision(footprints, groundMeshes, CAMPUS_BOUNDS);
  for (const { id, root, styleAt, colorMatches } of contextTiles) {
    const detail = buildContextFacades(root, {
      bounds: CAMPUS_BOUNDS,
      styleAt,
      sampleGround: collision.sampleGround,
    });
    reports.contextFacades[id] = {
      ...detail.userData.facades,
      profileIds: detail.userData.facadeProfileIds,
      colorMatches,
    };
    add(`facades-${id}`, detail, false, false);
  }
  const entries = buildCampusEntries(contextTiles, collision.sampleGround);
  reports.campusEntries = entries.userData.identified;
  add("campus-entry-plaques", entries, false, false);
  const landmarks = places.map(([id, name, position, spawn, description]) => ({
    id,
    name,
    position,
    spawn,
    description,
  }));
  const fountain = landmarks.find((p) => p.id === "fountain");
  fountain.position = [fountainCenter.x, 0.76, fountainCenter.z];
  fountain.spawn = [fountainCenter.x + 19, 0.76, fountainCenter.z + 5];
  for (const place of landmarks) {
    // Only static geometry determines saved spawn elevation.
    place.spawn[1] = collision.groundHeight(place.spawn[0], place.spawn[2]);
  }
  return {
    groundMeshes,
    collision,
    landmarks,
    root: campus,
    reports,
    fountainCenter: fountainCenter.toArray(),
  };
}
