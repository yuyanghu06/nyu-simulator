import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import * as THREE from "three";
import { loadCampus, CAMPUS_BOUNDS } from "../src/world.js";
import { createCollision } from "../src/collision.js";
import { createStreetScenes } from "../src/street-scenes.js";
import { createStreetDressing } from "../src/street-dressing.js";
import { createParkFences } from "../src/park-fences.js";
import { createPlayer, PLAYER_RADIUS, PLAYER_HEIGHT } from "../src/player.js";

const context = new Proxy(
  {},
  { get: (target, key) => target[key] ?? (() => {}) },
);
const canvas = () => ({
  getContext: () => context,
  addEventListener() {},
  focus() {},
  setPointerCapture() {},
});
globalThis.document = { createElement: canvas };
globalThis.window = new EventTarget();
globalThis.ProgressEvent = class ProgressEvent extends Event {
  constructor(type, init) {
    super(type);
    Object.assign(this, init);
  }
};
const NativeRequest = globalThis.Request;
globalThis.Request = class extends NativeRequest {
  constructor(url, options) {
    super(new URL(url, "http://campus.test"), options);
  }
};
globalThis.fetch = async (input) => {
  const path = new URL(
    typeof input === "string" ? input : input.url,
    "http://campus.test",
  ).pathname;
  return new Response(
    await readFile(new URL("../public" + path, import.meta.url)),
  );
};

const scene = new THREE.Scene();
const world = await loadCampus(scene);
const { collision } = world;
const stories = createStreetScenes(scene, collision);
const dressing = createStreetDressing(
  world,
  collision.sampleGround,
  stories.points,
);
scene.add(dressing.root);
collision.addObstacles(dressing.obstacles);
const fences = createParkFences(world);
scene.add(fences.root);
collision.addObstacles(fences.obstacles, { camera: false });
scene.updateMatrixWorld(true);

const blocked = (x, z, bottom, radius = PLAYER_RADIUS) =>
  collision.isBlocked(x, z, radius, { bottom, top: bottom + PLAYER_HEIGHT });
function makePlayer(position, angle) {
  const camera = new THREE.PerspectiveCamera();
  const player = createPlayer(new THREE.Scene(), camera, canvas(), collision);
  player.teleport(position, angle);
  player.setActive(true);
  return { player, camera };
}
function advance(player, frames, callback = () => {}) {
  for (let i = 0; i < frames; i++) {
    player.update(1 / 60, i / 60);
    callback();
  }
}
function average(points) {
  return points.reduce(
    ([x, z], [px, pz]) => [x + px / points.length, z + pz / points.length],
    [0, 0],
  );
}

test("all travel entries land a full animated body on real ground", () => {
  assert.equal(world.landmarks.length, 9);
  assert.equal(stories.points.length, 7);
  for (const place of [...world.landmarks, ...stories.points]) {
    const [x, y, z] = place.position;
    const spawn = place.spawn ?? [x + 2.5, y, z + 2.5];
    const land = collision.findOpenGround(spawn, PLAYER_RADIUS, PLAYER_HEIGHT);
    assert.ok(land, place.name);
    assert.ok(collision.sampleGround(land[0], land[2]), place.name);
    assert.ok(!blocked(land[0], land[2], land[1]), place.name);
    if (stories.points.includes(place)) {
      const position = new THREE.Vector3(...land);
      assert.equal(stories.nearby(position)?.id, place.id, place.name);
      assert.ok(stories.interact(position), place.name);
    }
  }
});

test("the fountain rim stops a sprint and the annular path is continuously supported", () => {
  const [x, , z] = world.fountainCenter;
  assert.ok(world.root.getObjectByName("washington-square-fountain-stone"));
  for (let i = 0; i < 32; i++) {
    const angle = (i * Math.PI) / 16;
    const dx = Math.cos(angle),
      dz = Math.sin(angle);
    for (const r of [11.7, 12, 12.4, 12.6, 14]) {
      const surface = collision.sampleGround(x + dx * r, z + dz * r);
      assert.ok(surface, "Gap on fountain approach at " + [angle, r]);
      assert.ok(
        Math.abs(surface.y - 0.73) < 0.16,
        "Sudden floor change at " + [angle, r, surface.y],
      );
    }
    if (i % 4 !== 0) continue;
    const { player } = makePlayer(
      [x + dx * 14, 0, z + dz * 14],
      Math.atan2(dx, dz),
    );
    player.input("KeyW", true);
    player.input("ShiftLeft", true);
    advance(player, 85);
    const distance = Math.hypot(player.position.x - x, player.position.z - z);
    assert.ok(
      distance > 11.45 && distance < 11.85,
      "Incorrect rim stop at " + [angle, distance],
    );
    assert.ok(Math.abs(player.position.y - 0.73) < 0.16);
  }
});

function meshFootprint(mesh, indexes) {
  const bounds = new THREE.Box3(),
    point = new THREE.Vector3();
  for (const i of indexes)
    bounds.expandByPoint(
      point
        .fromBufferAttribute(mesh.geometry.attributes.position, i)
        .applyMatrix4(mesh.matrixWorld),
    );
  return bounds;
}

test("each separate or batched visible tree trunk blocks the body on its actual trunk", () => {
  const retained = {};
  for (const source of [
    "washington-square-trees",
    "courant-garden",
    "park-vegetation",
  ]) {
    retained[source] = 0;
    world.root.getObjectByName(source).traverseVisible((mesh) => {
      if (!mesh.isMesh || mesh.isInstancedMesh) return;
      const position = mesh.geometry.attributes.position;
      const groups = new Map();
      if (source === "park-vegetation") {
        if (!mesh.name.includes("_trunk")) return;
        const index = mesh.geometry.index;
        for (let i = 0; i < index.count; i++) {
          const vertex = index.getX(i),
            group = Math.floor(vertex / 84);
          if (!groups.has(group)) groups.set(group, new Set());
          groups.get(group).add(vertex);
        }
      } else {
        if (position.count !== 46) return;
        groups.set(
          0,
          Array.from({ length: position.count }, (_, i) => i),
        );
      }
      for (const indexes of groups.values()) {
        const bounds = meshFootprint(mesh, indexes);
        const { x, z } = bounds.getCenter(new THREE.Vector3());
        if (
          x <= CAMPUS_BOUNDS.minX + PLAYER_RADIUS ||
          x >= CAMPUS_BOUNDS.maxX - PLAYER_RADIUS ||
          z <= CAMPUS_BOUNDS.minZ + PLAYER_RADIUS ||
          z >= CAMPUS_BOUNDS.maxZ - PLAYER_RADIUS
        )
          continue;
        const floor = collision.groundHeight(x, z);
        if (floor >= bounds.max.y || floor + PLAYER_HEIGHT <= bounds.min.y)
          continue;
        assert.ok(
          blocked(x, z, floor, 0.05),
          source + " visible trunk at " + [x, z],
        );
        retained[source]++;
      }
    });
  }
  assert.equal(retained["washington-square-trees"], 88);
  assert.equal(retained["courant-garden"], 7);
  assert.ok(retained["park-vegetation"] >= 20);
  console.log("Visible trunks with collision:", retained);
});

test("furniture and characters block at model height and retain their actual scene approaches", () => {
  const sources = new Map();
  const records = [
    ...dressing.obstacles,
    ...stories.obstacles,
    ...world.root.getObjectByName("gould-plaza").userData.obstacles,
  ];
  for (const record of records) {
    const [x, z] = average(record.polygon);
    assert.ok(Number.isFinite(record.bottom) && record.top > record.bottom);
    assert.ok(
      blocked(x, z, record.bottom, 0.005),
      record.source + " at " + [x, z],
    );
    sources.set(record.source, (sources.get(record.source) ?? 0) + 1);
  }
  for (const prop of [
    "benches",
    "parkLamps",
    "bins",
    "streetLamps",
    "racks",
    "treeBeds",
    "signs",
  ])
    assert.ok(sources.has("Street dressing: " + prop), prop);
  for (const point of stories.points) {
    assert.ok(sources.has("Character: " + point.id), point.name);
    if (point.id === "stern")
      assert.ok(!sources.has("Scene: " + point.id), point.name);
    else if (point.id !== "corner")
      assert.ok(sources.has("Scene: " + point.id), point.name);
  }
  assert.ok(
    [...sources.keys()].filter((label) => label.startsWith("Gould Plaza: "))
      .length >= 6,
  );
  assert.equal(stories.characters.length, 14);
  assert.equal(sources.get("Character: chess"), 3);
  for (const time of [0.25, 0.9, 1.8]) {
    stories.update(1 / 60, time);
    scene.updateMatrixWorld(true);
    for (const character of stories.characters) {
      const position = character.getWorldPosition(new THREE.Vector3());
      const bounds = new THREE.Box3().setFromObject(character, true);
      for (const y of [
        bounds.min.y + 0.12,
        (bounds.min.y + bounds.max.y) / 2,
        bounds.max.y - 0.05,
      ])
        assert.ok(
          collision.isBlocked(position.x, position.z, 0.05, {
            bottom: y - 0.015,
            top: y + 0.015,
          }),
          "Uncovered character height at " + [position.x, y, position.z],
        );
    }
  }
  console.log("Sized fixture records:", Object.fromEntries(sources));
});

test("legal running and jumping fit the avatar collision body", () => {
  const player = createPlayer(
    new THREE.Scene(),
    new THREE.PerspectiveCamera(),
    canvas(),
    createCollision([], [], CAMPUS_BOUNDS),
  );
  player.setActive(true);
  const vertex = new THREE.Vector3();
  let maxRadius = 0,
    maxHeight = 0;
  function measure() {
    player.avatar.updateMatrixWorld(true);
    player.avatar.traverseVisible((mesh) => {
      if (!mesh.isMesh) return;
      const positions = mesh.geometry.attributes.position;
      for (let i = 0; i < positions.count; i++) {
        vertex
          .fromBufferAttribute(positions, i)
          .applyMatrix4(mesh.matrixWorld)
          .sub(player.position);
        maxRadius = Math.max(maxRadius, Math.hypot(vertex.x, vertex.z));
        maxHeight = Math.max(maxHeight, vertex.y);
      }
    });
  }
  advance(player, 24, measure);
  player.input("KeyW", true);
  advance(player, 40, measure);
  player.input("ShiftLeft", true);
  advance(player, 60, measure);
  player.input("Space", true);
  advance(player, 1, measure);
  player.input("Space", false);
  advance(player, 60, measure);
  assert.ok(
    maxRadius > 0.55 && maxRadius <= PLAYER_RADIUS,
    "Observed body radius " + maxRadius,
  );
  assert.ok(
    maxHeight > 1.8 && maxHeight <= PLAYER_HEIGHT,
    "Observed body height " + maxHeight,
  );
  console.log("Observed animated body radius/height:", maxRadius, maxHeight);
});

test("clipped mapped wall sections still stop a body at street height", () => {
  const tiles = world.root.children.filter(({ name }) =>
    name.startsWith("tile-"),
  );
  assert.equal(tiles.length, 16);
  const vertices = Array.from({ length: 3 }, () => new THREE.Vector3());
  const point = new THREE.Vector3();
  let checked = 0;
  for (const tile of tiles) {
    const wall = tile.getObjectByName("wall");
    const {
      index,
      attributes: { position },
    } = wall.geometry;
    for (let i = 0; i < index.count; i += 3) {
      for (let j = 0; j < 3; j++)
        vertices[j]
          .fromBufferAttribute(position, index.getX(i + j))
          .applyMatrix4(wall.matrixWorld);
      const low = Math.min(...vertices.map(({ y }) => y));
      const high = Math.max(...vertices.map(({ y }) => y));
      if (low > 4 || high - low < 1) continue;
      point.copy(vertices[0]).add(vertices[1]).add(vertices[2]).divideScalar(3);
      const edges = vertices.map((v, j) =>
        v
          .clone()
          .sub(vertices[(j + 1) % 3])
          .setY(0),
      );
      const widest = edges.reduce((longest, edge) =>
        edge.lengthSq() > longest.lengthSq() ? edge : longest,
      );
      if (
        widest.lengthSq() < 0.25 ||
        point.x < CAMPUS_BOUNDS.minX + 1 ||
        point.x > CAMPUS_BOUNDS.maxX - 1 ||
        point.z < CAMPUS_BOUNDS.minZ + 1 ||
        point.z > CAMPUS_BOUNDS.maxZ - 1
      )
        continue;
      const normal = new THREE.Vector3(widest.z, 0, -widest.x).normalize();
      const ground = [0, 1.2, -1.2, 3, -3]
        .map((distance) => point.clone().addScaledVector(normal, distance))
        .map(({ x, z }) => collision.sampleGround(x, z))
        .find(Boolean);
      const floor = Math.max(0.02, ground?.y ?? 0.16);
      const section = floor + 1.2;
      if (section < low || section > high) continue;
      const endpoints = [];
      for (let k = 0; k < 3; k++) {
        const a = vertices[k],
          b = vertices[(k + 1) % 3];
        if (a.y > section !== b.y > section)
          endpoints.push(a.clone().lerp(b, (section - a.y) / (b.y - a.y)));
      }
      if (
        endpoints.length !== 2 ||
        endpoints[0].distanceTo(endpoints[1]) < 0.25
      )
        continue;
      point.copy(endpoints[0]).lerp(endpoints[1], 0.5);
      assert.ok(
        blocked(point.x, point.z, floor),
        tile.name + " wall at " + point.toArray(),
      );
      checked++;
    }
  }
  assert.ok(checked > 5000);
  console.log(
    "Street-height building sections checked across all sixteen retained tiles:",
    checked,
  );
});

test("Bobst's visible entrance detail is solid even where it extends outside the mapped footprint", () => {
  const facade = world.root.getObjectByName(
    "bobst-library fitted facade detail",
  );
  const {
    attributes: { position },
    index,
  } = facade.geometry;
  const corners = [
    new THREE.Vector3(),
    new THREE.Vector3(),
    new THREE.Vector3(),
  ];
  const centroid = new THREE.Vector3();
  let covered = 0;
  let outsideFootprint = 0;
  const mapped = createCollision(collision.footprints, [], CAMPUS_BOUNDS);
  const step = Math.max(1, Math.floor(index.count / 3 / 1200)) * 3;
  for (let i = 0; i + 2 < index.count; i += step) {
    for (let j = 0; j < 3; j++)
      corners[j]
        .fromBufferAttribute(position, index.getX(i + j))
        .applyMatrix4(facade.matrixWorld);
    centroid.copy(corners[0]).add(corners[1]).add(corners[2]).divideScalar(3);
    const floor = collision.groundHeight(centroid.x, centroid.z);
    const base = Math.min(...corners.map(({ y }) => y));
    const top = Math.max(...corners.map(({ y }) => y));
    if (top - base < 0.15 || top < floor + 0.1 || base > floor + 1.9) continue;
    covered++;
    if (!mapped.isBlocked(centroid.x, centroid.z, PLAYER_RADIUS))
      outsideFootprint++;
    assert.ok(
      blocked(centroid.x, centroid.z, floor),
      "Uncovered Bobst detail at " + centroid.toArray(),
    );
  }
  assert.ok(covered > 10 && outsideFootprint > 5);
  console.log(
    "Body-height Bobst façade probes and gaps covered outside the mapped polygon:",
    covered,
    outsideFootprint,
  );
});

test("walking beneath a cart canopy stays possible while the counter is solid", () => {
  const cart = scene.getObjectByName("Ceremonial Chaos Matcha");
  const floor = cart.position.y;
  const counter = cart.localToWorld(new THREE.Vector3(0, 0, 0));
  const underCanopy = cart.localToWorld(new THREE.Vector3(-1.85, 0, 0.99));
  assert.ok(blocked(counter.x, counter.z, floor, 0.02));
  assert.ok(!blocked(underCanopy.x, underCanopy.z, floor, 0.02));
  assert.ok(
    collision.isBlocked(underCanopy.x, underCanopy.z, 0.02, {
      bottom: floor + 2.85,
      top: floor + 3,
    }),
  );
});

test("the player walks under a low tree crown but cannot jump through it", () => {
  const x = -89.54081,
    z = -102.70344;
  const { player } = makePlayer([x - 0.84, 0, z], 0);
  player.input("KeyD", true);
  advance(player, 15);
  player.input("KeyD", false);
  advance(player, 24);
  assert.ok(Math.abs(player.position.x - x) < 0.07);
  assert.ok(Math.abs(player.position.z - z) < 0.005);

  const floor = player.position.y;
  let underside = Infinity;
  const instance = new THREE.Matrix4(),
    transform = new THREE.Matrix4(),
    inverse = new THREE.Matrix4(),
    local = new THREE.Vector3();
  world.root.traverseVisible((mesh) => {
    if (!mesh.isInstancedMesh || mesh.name !== "Stepped block canopies") return;
    mesh.geometry.computeBoundingBox();
    const bounds = mesh.geometry.boundingBox;
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, instance);
      transform.multiplyMatrices(mesh.matrixWorld, instance);
      local
        .copy(player.position)
        .applyMatrix4(inverse.copy(transform).invert());
      if (
        local.x >= bounds.min.x &&
        local.x <= bounds.max.x &&
        local.z >= bounds.min.z &&
        local.z <= bounds.max.z
      )
        underside = Math.min(
          underside,
          bounds.clone().applyMatrix4(transform).min.y,
        );
    }
  });
  assert.ok(underside > floor + PLAYER_HEIGHT && underside < floor + 2.5);

  player.input("Space", true);
  advance(player, 1);
  player.input("Space", false);
  let peak = player.position.y;
  const avatarBounds = new THREE.Box3();
  advance(player, 60, () => {
    peak = Math.max(peak, player.position.y);
    assert.ok(
      avatarBounds.setFromObject(player.avatar, true).max.y <=
        underside + 0.001,
      "Visible head entered a low canopy",
    );
  });
  assert.ok(peak > floor + 0.05 && Math.abs(player.position.y - floor) < 0.02);
});
