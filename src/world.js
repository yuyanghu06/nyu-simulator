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
import { buildPlazaFoundations } from "./landmarks/plaza-foundations.js";
import { createChristmasTree } from "./landmarks/christmas-tree.js";
import {
  createWashingtonArch,
  archPierFootprints,
} from "./landmarks/washington-arch.js";
import {
  enhanceCourantAsync,
  enhanceSternAsync,
} from "./landmarks/courant-stern.js";
import { freezeStaticSubtree } from "./landmarks/map-resources.js";
import { createCollision } from "./collision.js";
import { createSouthSidewalk } from "./south-sidewalk.js";
import { createFifthAvenueSidewalk } from "./fifth-avenue-sidewalk.js";
import {
  CAMPUS_BOUNDS,
  CAMPUS_FACADE_BOUNDS,
  isCampusPoint,
  showsCampusPoint,
} from "./campus-extent.js";
import { PLAYER_HEIGHT, PLAYER_RADIUS } from "./player.js";
import {
  createCanopyObstacles,
  createMappedVegetationObstacles,
} from "./asset-collision.js";
import { createFountainStone } from "./fountain-stone.js";
import { enhanceParkFoliage, createBlockCanopies } from "./foliage.js";
import { buildContextFacades } from "./architecture/context-facades.js";
import {
  finishBuilding,
  finishBuildingMaterial,
} from "./architecture/building-art.js";
import { enhanceNyuFacade } from "./architecture/nyu-facades.js";
import { fitBobstInterior } from "./architecture/bobst-entry.js";
import { buildCampusEntries } from "./architecture/campus-entries.js";
import {
  colorMappedWalls,
  getFacadeProfile,
} from "./architecture/facade-profiles.js";

export { CAMPUS_BOUNDS };

const fifthAvenueBackground = ["tile-0_-3.glb", "tile-1_-3.glb"];
const modeledBuildings = new Set([
  "bobst-library",
  "courant-institute",
  "elab",
  "global",
  "kimmel",
  "lipton-hall",
  "plaza-building-foundations",
  "silver",
  "stern-school-of-business",
  "washington-square-arch",
]);
const url = (name) => `/campus/${name}`;
const json = async (name) => {
  const response = await fetch(url(name));
  if (!response.ok) throw new Error(`Could not load campus ${name}`);
  return response.json();
};

// Retain only triangles touching the part of the original map we use.
// Mesh-local coordinates are transformed before testing; original GLBs stay intact.
function clip(root, includesPoint) {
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
        return includesPoint(point.x, point.z);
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
    "Walk through the open park-side doors to explore the library atrium.",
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
    [-90.5, 0.18, 49.78],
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
  const buildingContext = finishBuildingMaterial(context.clone());
  const campus = new THREE.Group();
  campus.name = "Washington Square campus";
  scene.add(campus);
  const avenue = new THREE.Group();
  avenue.name = "Fifth Avenue background";
  campus.add(avenue);
  const reports = { contextFacades: {}, nyuFacades: {} };
  const contextTiles = [];
  function add(id, root, isGround = false, castShadow = true) {
    root.name = id;
    root.userData.landmark = id;
    if (isGround)
      root.traverse((m) => {
        if (m.isMesh && m.visible) groundMeshes.push(m);
      });
    groundMeshes.push(...(root.userData.entranceGround ?? []));
    root.traverse((m) => {
      if (m.isMesh) {
        m.receiveShadow = true;
        m.castShadow = castShadow;
      }
    });
    if (modeledBuildings.has(id) || id.startsWith("facades-"))
      finishBuilding(root);
    freezeStaticSubtree(root, { keepRootDynamic: false });
    campus.add(root);
    roots.set(id, root);
  }
  const jobs = [
    ...tiles.map((t) => ({ id: t.file, path: `tiles/${t.file}`, tile: true })),
    ...fifthAvenueBackground.map((id) => ({
      id,
      path: `tiles/${id}`,
      tile: true,
      distant: true,
    })),
    ...[
      "bobst-library",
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
        if (m.isMesh)
          m.material =
            m.name === "wall" || m.name === "roof" ? buildingContext : context;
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
      clip(root, showsCampusPoint);
      if (!task.distant) {
        const styleAt = getFacadeProfile(task.id);
        const colorMatches = colorMappedWalls(root, styleAt);
        contextTiles.push({ id: task.id, root, styleAt, colorMatches });
      }
    } else if (task.id === "bobst-library") {
      const placement = placements.bobstLibrary,
        container = new THREE.Group();
      container.add(root);
      container.position.fromArray(placement.position);
      container.scale.fromArray(placement.scale);
      container.rotation.y = placement.rotationY;
      root = container;
    } else if (task.id === "courant-institute") await enhanceCourantAsync(root);
    else if (task.id === "stern-school-of-business")
      await enhanceSternAsync(root);
    // The street GLB is already cut to the visible extent by the map packer.
    else if (task.id === "park-vegetation") clip(root, isCampusPoint);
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
    if (task.distant) {
      root.name = task.id;
      freezeStaticSubtree(root, { keepRootDynamic: false });
      avenue.add(root);
    } else add(task.id, root, task.id === "streets-parks");
    loaded++;
    onProgress(loaded / jobs.length);
  }
  for (let i = 0; i < jobs.length; i += 4)
    await Promise.all(jobs.slice(i, i + 4).map(job));
  const arch = createWashingtonArch(placements.washingtonSquareArch);
  add("washington-square-arch", arch);
  reports.arch = arch.userData.architecture;
  // The pavement export has a hole beneath the arch's open passage.
  const archPaving = new THREE.Group();
  archPaving.position.copy(arch.position);
  archPaving.rotation.copy(arch.rotation);
  const parkMaterial = groundMeshes.find(
    (mesh) => mesh.name === "Park_paving",
  ).material;
  const archFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(9.8, 8.65),
    parkMaterial,
  );
  archFloor.name = "Park_paving";
  archFloor.rotation.x = -Math.PI / 2;
  archFloor.position.set(0, 0.044, -0.26);
  archPaving.add(archFloor);
  add("arch-passage-paving", archPaving, true, false);
  const plaza = createGouldPlaza();
  const plazaFoliage = createBlockCanopies(plaza.userData.planting.crowns);
  reports.plazaFoliage = plazaFoliage.userData;
  add("plaza-block-canopies", plazaFoliage);
  add("gould-plaza", plaza);
  groundMeshes.push(...plaza.userData.groundMeshes);
  const sidewalk = createSouthSidewalk(groundMeshes);
  add("south-sidewalk", sidewalk.root, false, false);
  groundMeshes.push(...sidewalk.groundMeshes);
  const avenueSidewalk = createFifthAvenueSidewalk(groundMeshes);
  add("fifth-avenue-sidewalk", avenueSidewalk, true, false);
  campus.updateMatrixWorld(true);
  const bobstAtrium = fitBobstInterior(roots.get("bobst-library"), footprints);
  groundMeshes.push(bobstAtrium.floor);
  freezeStaticSubtree(bobstAtrium.root, { keepRootDynamic: false });
  // Fountain basin and the two arch piers have walk-around collision. The arch
  // opening deliberately stays open rather than blocking its complete rectangle.
  const fountainBox = new THREE.Box3().setFromObject(
    roots.get("washington-square-fountain"),
  );
  const fountainCenter = fountainBox.getCenter(new THREE.Vector3());
  const fountainStone = createFountainStone(fountainCenter.toArray());
  add("washington-square-fountain-stone", fountainStone.root);
  fountainStone.root.updateMatrixWorld(true);
  groundMeshes.push(...fountainStone.groundMeshes);
  const basin = Array.from({ length: 80 }, (_, i) => [
    fountainCenter.x + Math.cos((i * Math.PI) / 40) * 11,
    fountainCenter.z + Math.sin((i * Math.PI) / 40) * 11,
  ]);
  footprints.push(basin);
  footprints.push(...archPierFootprints(arch));
  const collision = createCollision(
    footprints.filter((polygon) => polygon !== bobstAtrium.footprint),
    groundMeshes,
    CAMPUS_BOUNDS,
  );
  collision.addObstacles(bobstAtrium.obstacles);
  add(
    "plaza-building-foundations",
    buildPlazaFoundations(
      roots.get("stern-school-of-business"),
      roots.get("courant-institute"),
      collision.sampleGround,
    ),
  );
  collision.addObstacles(plaza.userData.obstacles);
  for (const id of [
    "washington-square-trees",
    "courant-garden",
    "park-vegetation",
  ]) {
    collision.addObstacles(createMappedVegetationObstacles(roots.get(id)));
  }
  for (const id of [
    "park-block-canopies",
    "courant-block-canopies",
    "supplemental-block-canopies",
    "plaza-block-canopies",
  ]) {
    collision.addObstacles(createCanopyObstacles(roots.get(id)));
  }
  for (const root of roots.values()) {
    if (root.userData.facadeObstacles)
      collision.addObstacles(root.userData.facadeObstacles);
  }
  const christmasTree = createChristmasTree(arch, collision.sampleGround);
  add("christmas-tree", christmasTree.root);
  reports.christmasTree = christmasTree.root.userData.christmasTree;
  collision.addObstacles([christmasTree.obstacle]);
  for (const { id, root, styleAt, colorMatches } of contextTiles) {
    const detail = buildContextFacades(root, {
      bounds: CAMPUS_FACADE_BOUNDS,
      styleAt,
      sampleGround: collision.sampleGround,
      isBlocked: collision.isBlocked,
    });
    reports.contextFacades[id] = {
      ...detail.userData.facades,
      profileIds: detail.userData.facadeProfileIds,
      colorMatches,
      frontages: detail.userData.frontages,
      stoopObstacles: detail.userData.stoopObstacles,
      foundations: detail.userData.foundations,
    };
    collision.addObstacles(detail.userData.stoopObstacles);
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
  const bobst = landmarks.find((p) => p.id === "bobst");
  bobst.spawn = bobstAtrium.spawn;
  bobst.arrivalYaw = bobstAtrium.arrivalYaw;
  for (const place of landmarks) {
    place.spawn =
      collision.findOpenGround(place.spawn, PLAYER_RADIUS, PLAYER_HEIGHT) ??
      place.spawn;
  }
  return {
    groundMeshes,
    collision,
    mapFootprints: footprints,
    landmarks,
    bobstAtrium,
    root: campus,
    reports,
    fountainCenter: fountainCenter.toArray(),
    fountainBasin: basin,
  };
}
