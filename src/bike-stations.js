import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { CITI_BIKE_COLOR, createCampusBike } from "./campus-bike.js";
import { boxObstacle } from "./prop-obstacle.js";

const sites = [
  ["arch", "Washington Square Arch", 18, -61.5, 0.575],
  ["south", "Washington Square South", 3, 88, Math.PI + 0.575],
  ["silver", "Silver Center", 104, 51, Math.PI - 0.996],
];
const dockSlots = [-1.25, -0.12, 1.01, 2.14];
const kioskX = -2.38;
const dockZ = -0.68;
const bikeZ = 0.1;

function boxModel(parts) {
  const root = new THREE.Group();
  const batches = new Map();
  for (const [color, size, position] of parts) {
    if (!batches.has(color)) batches.set(color, []);
    batches
      .get(color)
      .push(new THREE.BoxGeometry(...size).translate(...position));
  }
  for (const [color, geometries] of batches) {
    const geometry = mergeGeometries(geometries);
    for (const part of geometries) part.dispose();
    root.add(
      new THREE.Mesh(
        geometry,
        new THREE.MeshStandardMaterial({ color, roughness: 0.67 }),
      ),
    );
  }
  return root;
}

function kioskFace() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#0861b8";
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = "#72cbff";
  ctx.fillRect(0, 0, 512, 13);
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.font = "bold 82px sans-serif";
  ctx.fillText("citi bike", 256, 128);
  ctx.font = "600 31px sans-serif";
  ctx.fillText("BIKE SHARE", 256, 194);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(
    new THREE.PlaneGeometry(0.83, 0.415),
    new THREE.MeshBasicMaterial({ map }),
  );
}

function makeKiosk() {
  const root = boxModel([
    ["#404e59", [0.89, 0.08, 0.49], [0, 0.04, 0]],
    ["#d7e1e5", [0.76, 1.97, 0.32], [0, 1.01, 0]],
    [CITI_BIKE_COLOR, [0.89, 0.465, 0.37], [0, 1.82, 0]],
    ["#273743", [0.46, 0.365, 0.023], [0, 1.34, 0.17]],
    ["#527990", [0.368, 0.24, 0.008], [0, 1.375, 0.185]],
    ["#6ecbea", [0.145, 0.017, 0.008], [0, 1.325, 0.191]],
    ["#273743", [0.145, 0.058, 0.023], [0, 1.045, 0.17]],
    ["#376498", [0.64, 0.18, 0.025], [0, 0.37, 0.17]],
  ]);
  const front = kioskFace();
  front.position.set(0, 1.82, 0.188);
  const back = front.clone();
  back.position.z = -0.188;
  back.rotation.y = Math.PI;
  root.add(front, back);
  return root;
}

function makeDock() {
  return boxModel([
    ["#646e74", [0.53, 0.07, 0.59], [0, 0.034, 0.12]],
    ["#c6d0d5", [0.22, 0.57, 0.28], [0, 0.317, 0]],
    [CITI_BIKE_COLOR, [0.245, 0.155, 0.3], [0, 0.54, 0.004]],
    ["#233644", [0.13, 0.19, 0.13], [0, 0.355, 0.149]],
    ["#78d9b9", [0.059, 0.021, 0.012], [0, 0.553, 0.158]],
  ]);
}

export function createBikeStations(collision) {
  const root = new THREE.Group();
  root.name = "Campus Citi Bike stations";
  const obstacles = [];
  const kioskModel = makeKiosk();
  const dockModel = makeDock();
  const bikeModel = createCampusBike(CITI_BIKE_COLOR).root;
  bikeModel.visible = true;

  const stations = sites.map(([id, label, x, z, heading]) => {
    const group = new THREE.Group();
    group.name = `Citi Bike · ${label}`;
    const y = collision.groundHeight(x, z);
    group.position.set(x, y, z);
    group.rotation.y = heading;
    root.add(group);
    group.updateMatrixWorld(true);

    function placeModel(model, localX, localZ, bounds) {
      const object = model.clone();
      object.position.set(localX, 0, localZ);
      const ground = group.localToWorld(object.position.clone());
      object.position.y = collision.groundHeight(ground.x, ground.z) - y;
      group.add(object);
      object.updateMatrixWorld(true);
      obstacles.push(
        boxObstacle(bounds, object.matrixWorld, {
          camera: model === kioskModel,
          source: `citi-bike-${id}`,
        }),
      );
      return object;
    }

    placeModel(kioskModel, kioskX, dockZ, {
      min: { x: -0.445, y: 0, z: -0.245 },
      max: { x: 0.445, y: 2.06, z: 0.245 },
    });
    dockSlots.forEach((slot, index) => {
      placeModel(dockModel, slot, dockZ, {
        min: { x: -0.265, y: 0, z: -0.175 },
        max: { x: 0.265, y: 0.618, z: 0.415 },
      });
      if (index === 1) return;
      const bike = placeModel(bikeModel, slot, bikeZ, {
        min: { x: -0.29, y: 0, z: -0.93 },
        max: { x: 0.29, y: 1.06, z: 0.93 },
      });
      bike.rotation.y = Math.PI;
    });

    const approach = group.localToWorld(new THREE.Vector3(0, 0, 2.8));
    approach.y = collision.groundHeight(approach.x, approach.z);
    const place = {
      id: `citi-bike-${id}`,
      name: `Citi Bike · ${label}`,
      description: "Pick up a blue bike at the docks.",
      category: "Bike stations",
      position: [x, y, z],
      spawn: approach.toArray(),
    };
    return { group, place };
  });

  const local = new THREE.Vector3();
  return {
    root,
    obstacles,
    places: stations.map(({ place }) => place),
    nearby(position) {
      for (const { group, place } of stations) {
        group.worldToLocal(local.copy(position));
        if (
          Math.abs(local.x) <= 3.4 &&
          Math.abs(local.y) <= 1 &&
          local.z >= 0.7 &&
          local.z <= 4.5
        )
          return place;
      }
    },
  };
}
