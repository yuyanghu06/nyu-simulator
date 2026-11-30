import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import * as THREE from "three";
import { loadCampus, CAMPUS_BOUNDS } from "../src/world.js";
import { createStreetScenes } from "../src/street-scenes.js";
import { createStreetDressing } from "../src/street-dressing.js";
import { createStreetMarkings } from "../src/street-markings.js";
import { createPlayer } from "../src/player.js";

const context = new Proxy(
  {},
  {
    get(target, key) {
      return target[key] ?? (() => {});
    },
  },
);
const canvas = () => ({
  width: 0,
  height: 0,
  getContext: () => context,
  addEventListener() {},
  focus() {},
  setPointerCapture() {},
});
globalThis.document = { createElement: () => canvas() };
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
    await readFile(new URL(`../public${path}`, import.meta.url)),
  );
};

const scene = new THREE.Scene();
const world = await loadCampus(scene);
const stories = createStreetScenes(scene, world.collision);
const mapFootprints = world.collision.footprints.length;
const dressing = createStreetDressing(
  world,
  world.collision.sampleGround,
  stories.points,
);
world.collision.addObstacles(dressing.obstacles);

function makePlayer() {
  const camera = new THREE.PerspectiveCamera(58, 1.6, 0.1, 3000);
  const player = createPlayer(
    new THREE.Scene(),
    camera,
    canvas(),
    world.collision,
  );
  player.setActive(true);
  return { player, camera };
}
function advance(player, seconds, time = 0) {
  for (let i = 0; i < seconds * 60; i++) player.update(1 / 60, time + i / 60);
}

test("all retained city tiles have windows fitted directly on mapped walls", async () => {
  const tiles = JSON.parse(
    await readFile(new URL("../public/campus/tiles.json", import.meta.url)),
  );
  for (const { file } of tiles) {
    const walls = world.root.getObjectByName(file).getObjectByName("wall");
    const report = world.reports.contextFacades[file];
    if (!walls.geometry.index.count) continue;
    const details = world.root.getObjectByName(`facades-${file}`);
    const windows = details.getObjectByName("Windows, entries and cornices");
    assert.ok(report.surfaces > 0 && report.windows > 0 && windows, file);
    const mapped = new THREE.Box3()
      .setFromObject(walls, true)
      .expandByScalar(0.2);
    const fitted = new THREE.Box3().setFromObject(details, true);
    assert.ok(mapped.containsBox(fitted), `${file} detail escaped the walls`);

    const { position, normal } = windows.geometry.attributes;
    const { index } = windows.geometry;
    for (const percentile of [0.2, 0.5, 0.8]) {
      const triangle = 3 * Math.floor((index.count / 3 - 1) * percentile);
      const vertex = index.getX(triangle);
      const point = new THREE.Vector3()
        .fromBufferAttribute(position, vertex)
        .add(
          new THREE.Vector3().fromBufferAttribute(
            position,
            index.getX(triangle + 1),
          ),
        )
        .add(
          new THREE.Vector3().fromBufferAttribute(
            position,
            index.getX(triangle + 2),
          ),
        )
        .divideScalar(3);
      const outward = new THREE.Vector3().fromBufferAttribute(normal, vertex);
      const ray = new THREE.Raycaster(
        point.addScaledVector(outward, 0.06),
        outward.negate(),
        0,
        0.22,
      );
      assert.ok(
        ray.intersectObject(walls).length,
        `${file} has detached detail`,
      );
    }
  }
});

test("rendered street doors sit near real sidewalk height", () => {
  let inspected = 0;
  for (const [file, report] of Object.entries(world.reports.contextFacades)) {
    if (!report.entries) continue;
    const glazing = world.root
      .getObjectByName(`facades-${file}`)
      .getObjectByName("Windows, entries and cornices");
    const { position, normal, uv } = glazing.geometry.attributes;
    const { width, height } = glazing.material.map.image;
    const left = new THREE.Vector3();
    const right = new THREE.Vector3();
    const front = new THREE.Vector3();
    const sample = new THREE.Vector3();
    let doors = 0;
    for (let i = 0; i < position.count; i += 4) {
      // The atlas uses dedicated campus and arched door art. The commercial
      // slot also paints wider shop windows, so only count the narrow quads.
      const slot = Math.floor((uv.getX(i) * width) / height);
      if (slot !== 7 && slot !== 8 && slot !== 15) continue;
      left.fromBufferAttribute(position, i);
      right.fromBufferAttribute(position, i + 1);
      if (slot === 7 && left.distanceTo(right) > 1.45) continue;
      const bottom = left.lerp(right, 0.5);
      front.fromBufferAttribute(normal, i);
      let nearSidewalk = false;
      for (let distance = 0.25; distance <= 3.5; distance += 0.25) {
        sample.copy(bottom).addScaledVector(front, distance);
        const hit = world.collision.sampleGround(sample.x, sample.z);
        if (
          hit &&
          /walk|paving/i.test(hit.name) &&
          Math.abs(bottom.y - hit.y) < 0.65
        ) {
          nearSidewalk = true;
          break;
        }
      }
      assert.ok(
        nearSidewalk,
        `${file} door at ${bottom.toArray()} is above its sidewalk`,
      );
      doors++;
    }
    assert.equal(doors, report.entries, `${file} rendered door count`);
    inspected += doors;
  }
  assert.ok(inspected > 20, "Street frontages should still have visible doors");
});

test("Bobst and Lipton detail stays with each building and campus plaques are reachable", () => {
  for (const id of ["bobst-library", "lipton-hall"]) {
    const building = world.root.getObjectByName(id);
    const trim = building.getObjectByName(`${id} fitted facade detail`);
    const sourceBounds = new THREE.Box3();
    for (const child of building.children)
      if (child !== trim) sourceBounds.expandByObject(child, true);
    const detailBounds = new THREE.Box3().setFromObject(trim, true);
    const { windows, entryBays } = world.reports.nyuFacades[id];
    assert.ok(windows > 100 && entryBays > 0, `${id} lost its street detail`);
    sourceBounds.min.y = Math.min(sourceBounds.min.y, 0);
    assert.ok(
      sourceBounds.expandByScalar(0.5).containsBox(detailBounds),
      `${id} trim extends past its mapped building`,
    );
    assert.ok(detailBounds.min.y < 0.5, `${id} street trim is floating`);
  }

  const markers = world.root.getObjectByName("campus-entry-plaques")
    .children[0];
  const { position, normal } = markers.geometry.attributes;
  const names = world.reports.campusEntries;
  assert.ok(
    names.includes("Vanderbilt Hall") && names.includes("Goddard Hall"),
  );
  assert.equal(position.count, names.length * 4);
  for (const [i, name] of names.entries()) {
    const corner = new THREE.Vector3().fromBufferAttribute(position, i * 4);
    const outward = new THREE.Vector3().fromBufferAttribute(normal, i * 4);
    const approach = [1, 1.6, 2.3, 3.4].some((distance) => {
      const { x, z } = corner.clone().addScaledVector(outward, distance);
      const ground = world.collision.sampleGround(x, z);
      return (
        ground &&
        Math.abs(corner.y - ground.y - 2.65) < 0.65 &&
        !world.collision.isBlocked(x, z, 0.42)
      );
    });
    assert.ok(approach, `${name} plaque has no walkable approach`);
  }
});

test("park, plaza and garden canopies are solid blocks at their mapped locations", () => {
  const patches = [
    ["park-block-canopies", "foliage", "washington-square-trees"],
    ["supplemental-block-canopies", "supplementalFoliage", "park-vegetation"],
    ["courant-block-canopies", "courantFoliage", "courant-garden"],
    ["plaza-block-canopies", "plazaFoliage", "gould-plaza"],
  ];
  for (const [id, report, original] of patches) {
    const [blocks] = world.root.getObjectByName(id).children;
    const stats = world.reports[report];
    assert.ok(stats.treeCount > 0 && blocks.count > stats.treeCount, id);
    assert.equal(blocks.geometry.type, "BoxGeometry");
    assert.equal(blocks.material.alphaTest, 0);
    assert.equal(blocks.material.transparent, false);
    const mapped = new THREE.Box3()
      .setFromObject(world.root.getObjectByName(original), true)
      .expandByScalar(3);
    assert.ok(mapped.containsBox(new THREE.Box3().setFromObject(blocks)), id);
    const transform = new THREE.Matrix4();
    const center = new THREE.Vector3();
    for (let i = 0; i < blocks.count; i++) {
      blocks.getMatrixAt(i, transform);
      center.setFromMatrixPosition(transform).applyMatrix4(blocks.matrixWorld);
      const floor = world.collision.groundHeight(center.x, center.z);
      assert.ok(center.y > floor, `${id} block center is below its surface`);
    }
  }
});

test("campus loading preserves walkable landmark arrivals, arch passage, and actual raised ground", () => {
  for (const place of world.landmarks) {
    assert.equal(
      world.collision.isBlocked(place.spawn[0], place.spawn[2], 0.45),
      false,
      `${place.name} arrival is blocked`,
    );
    assert.ok(
      place.spawn[0] > CAMPUS_BOUNDS.minX &&
        place.spawn[0] < CAMPUS_BOUNDS.maxX,
    );
    assert.ok(
      place.spawn[2] > CAMPUS_BOUNDS.minZ &&
        place.spawn[2] < CAMPUS_BOUNDS.maxZ,
    );
  }
  assert.equal(
    world.collision.isBlocked(19.191, -46.167, 0.4),
    false,
    "Arch passage must remain open",
  );
  assert.equal(
    world.collision.isBlocked(25.0, -42.0, 0.4),
    true,
    "Arch pier must block passage",
  );
  assert.equal(
    world.collision.isBlocked(-10.595, -0.79, 0.4),
    true,
    "Fountain basin must stop walking",
  );
  assert.equal(
    world.collision.isBlocked(330, 0),
    true,
    "Player cannot leave the loaded campus",
  );
  const park = world.collision.groundHeight(19, -23);
  assert.ok(park > 0.6 && park < 0.9, `Park elevation ${park}`);
  const plaza = world.collision.groundHeight(115, 195);
  assert.ok(plaza > 3 && plaza < 4, `Gould Plaza elevation ${plaza}`);
});

test("walking, sprinting, pause and jumping produce the expected player movement", () => {
  const { player } = makePlayer();
  const start = player.position.clone();
  player.input("KeyW", true);
  advance(player, 1);
  player.input("KeyW", false);
  const walkDistance = start.distanceTo(player.position);
  assert.ok(
    walkDistance > 3 && walkDistance < 4,
    `Walk distance ${walkDistance}`,
  );
  player.teleport([19, 0.76, -23]);
  player.input("KeyW", true);
  player.input("ShiftLeft", true);
  advance(player, 1);
  assert.ok(
    start.distanceTo(player.position) > walkDistance * 1.8,
    "Sprinting must be faster",
  );
  player.setActive(false);
  const paused = player.position.clone();
  advance(player, 1);
  assert.ok(paused.distanceTo(player.position) < 0.001, "Paused player moved");
  player.teleport([19, 0.76, -23]);
  player.setActive(true);
  const floor = player.position.y;
  player.input("Space", true);
  advance(player, 0.2);
  player.input("Space", false);
  assert.ok(player.position.y > floor + 0.4, "Jump did not rise");
  advance(player, 1);
  assert.ok(
    Math.abs(player.position.y - floor) < 0.01,
    "Jump did not return to ground",
  );
});

test("walking cannot enter a building, and switching from flight returns to safe ground", () => {
  const { player, camera } = makePlayer();
  const bobst = world.landmarks.find((p) => p.id === "bobst");
  player.teleport(bobst.spawn, Math.PI);
  player.input("KeyW", true);
  player.input("ShiftLeft", true);
  advance(player, 15);
  assert.equal(
    world.collision.isBlocked(player.position.x, player.position.z, 0.4),
    false,
    "Walked into building",
  );
  assert.ok(
    player.position.z < 160,
    `Walked through Bobst to z=${player.position.z}`,
  );
  player.input("ShiftLeft", false);
  player.input("KeyW", false);
  player.setMode("fly");
  player.input("Space", true);
  advance(player, 1);
  player.input("Space", false);
  assert.ok(player.position.y >= 33, "Flight did not rise");
  player.setMode("walk");
  assert.equal(
    world.collision.isBlocked(player.position.x, player.position.z, 0.4),
    false,
  );
  assert.ok(
    Math.abs(
      player.position.y -
        world.collision.groundHeight(player.position.x, player.position.z),
    ) < 0.01,
  );
  player.setView("first");
  player.update(1 / 60, 1);
  assert.equal(
    player.avatar.visible,
    false,
    "First-person character should not obscure view",
  );
  assert.ok(Math.abs(camera.position.y - player.position.y - 1.5) < 0.01);
});

test("all street encounters are reachable and return their own dialogue; shirt changes do not recolor other people", () => {
  assert.equal(stories.points.length, 7);
  for (const place of stories.points) {
    assert.equal(
      world.collision.isBlocked(place.position[0], place.position[2], 0.4),
      false,
      `${place.name} is inside a building`,
    );
    const p = new THREE.Vector3(...place.position);
    assert.equal(stories.nearby(p)?.id, place.id);
    assert.equal(stories.interact(p)?.title, place.name);
    assert.ok(stories.interact(p)?.text.length > 25);
  }
  assert.equal(stories.interact(new THREE.Vector3(300, 0, 300)), null);
  const { player } = makePlayer();
  const otherColor =
    stories.characters[0].userData.torso.material.color.clone();
  player.setShirt("#39765a");
  assert.equal(
    player.avatar.userData.torso.material.color.getHexString(),
    "39765a",
  );
  assert.ok(
    stories.characters[0].userData.torso.material.color.equals(otherColor),
  );
});

test("Pigeon Man summons birds into flight, then the flock lands", () => {
  const point = stories.points.find((p) => p.id === "pigeons");
  const pigeons = scene
    .getObjectByName("The Pigeon Man")
    .children.filter((o) => o.userData.wings);
  assert.equal(pigeons.length, 22);
  stories.update(15, 0);
  assert.ok(pigeons.every((p) => p.position.y < 0.1));
  stories.interact(new THREE.Vector3(...point.position));
  stories.update(1, 1);
  assert.ok(
    pigeons.every((p) => p.position.y > 1.5),
    "Summoned birds did not rise",
  );
  stories.update(15, 16);
  assert.ok(
    pigeons.every((p) => p.position.y < 0.1),
    "Birds did not land",
  );
});

test("the ground index finds the same walking surfaces as the loaded mesh", () => {
  const fixtures = [
    { x: 19, z: -23, surface: "Park_paving" },
    { x: 70.03, z: 140.01, surface: "Mapped_walk_surface" },
    { x: 21.88, z: -71.71, surface: "Mapped_crossing_surface" },
    { x: 115, z: 195, surface: "Gould Plaza paving" },
  ];
  const ray = new THREE.Raycaster(undefined, new THREE.Vector3(0, -1, 0), 0, 9);
  for (const { x, z, surface } of fixtures) {
    ray.ray.origin.set(x, 8, z);
    const [meshHit] = ray.intersectObjects(world.groundMeshes, false);
    assert.ok(meshHit, `No ground mesh hit at ${x}, ${z}`);
    const hit = world.collision.sampleGround(x, z);
    assert.equal(hit.name, surface);
    assert.ok(Math.abs(hit.y - meshHit.point.y) < 0.001);
  }
});

test("furniture blocks its solid footprint while preserving map geometry and scene approaches", () => {
  assert.ok(dressing.obstacles.length > 0, "No furniture was placed");
  assert.equal(world.collision.footprints.length, mapFootprints);
  for (const obstacle of dressing.obstacles) {
    const [x, z] = obstacle.reduce(
      ([cx, cz], [x, z]) => [
        cx + x / obstacle.length,
        cz + z / obstacle.length,
      ],
      [0, 0],
    );
    assert.ok(
      world.collision.isBlocked(x, z, 0),
      `Furniture is passable at ${x}, ${z}`,
    );
  }
  for (const point of stories.points) {
    const arrival = point.spawn ?? [
      point.position[0] + 2.5,
      point.position[1],
      point.position[2] + 2.5,
    ];
    assert.equal(
      world.collision.isBlocked(arrival[0], arrival[2], 0.42),
      false,
      `Arrival for ${point.name} is blocked`,
    );
    assert.equal(stories.nearby(new THREE.Vector3(...arrival))?.id, point.id);
    if (point.id.startsWith("matcha")) {
      const surface = world.collision.sampleGround(arrival[0], arrival[2]);
      assert.match(
        surface.name,
        /walk|paving/i,
        `${point.name} arrival leaves the sidewalk`,
      );
    }
  }
});

test("crosswalk paint follows roads and crossing ramps without floating", () => {
  const paint = createStreetMarkings(world.collision.sampleGround);
  const positions = paint.geometry.getAttribute("position");
  assert.ok(positions.count >= 6, "No painted stripes were added");
  for (let i = 0; i < positions.count; i += 6) {
    const x = (positions.getX(i) + positions.getX(i + 1)) / 2;
    const z = (positions.getZ(i) + positions.getZ(i + 1)) / 2;
    const hit = world.collision.sampleGround(x, z);
    assert.match(
      hit?.name ?? "",
      /road|crossing/i,
      `Stripe center at ${x}, ${z} leaves pavement`,
    );
    const surfaceY = (positions.getY(i) + positions.getY(i + 1)) / 2;
    assert.ok(
      surfaceY >= hit.y - 0.001 && surfaceY <= hit.y + 0.03,
      `Stripe height ${surfaceY} does not follow ground height ${hit.y}`,
    );
  }
});
