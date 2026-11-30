import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import * as THREE from "three";
import {
  createWashingtonArch,
  archPierFootprints,
} from "../src/landmarks/washington-arch.js";
import { createCollision } from "../src/collision.js";
import { loadCampus } from "../src/world.js";
import { createPlayer, PLAYER_RADIUS } from "../src/player.js";
import { createParkFences } from "../src/park-fences.js";
import { createStreetScenes } from "../src/street-scenes.js";
import { createStreetDressing } from "../src/street-dressing.js";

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
globalThis.ProgressEvent = class extends Event {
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
const loadedPaths = [];
globalThis.fetch = async (input) => {
  const path = new URL(
    typeof input === "string" ? input : input.url,
    "http://campus.test",
  ).pathname;
  loadedPaths.push(path);
  return new Response(
    await readFile(new URL(`../public${path}`, import.meta.url)),
  );
};
const placements = JSON.parse(
  await readFile(new URL("../public/campus/placements.json", import.meta.url)),
);
const arch = createWashingtonArch(placements.washingtonSquareArch);
arch.position.set(0, 0, 0);
arch.rotation.set(0, 0, 0);
arch.updateMatrixWorld(true);
const ray = new THREE.Raycaster();
const forward = (x, y) => {
  ray.set(new THREE.Vector3(x, y, -10), new THREE.Vector3(0, 0, 1));
  ray.far = 20;
  return ray.intersectObject(arch, true);
};
const world = await loadCampus(new THREE.Scene());
const placedArch = world.root.getObjectByName("washington-square-arch");

test("arch uses the official proportions and has a genuinely curved open passage", () => {
  const bounds = new THREE.Box3().setFromObject(arch);
  const size = bounds.getSize(new THREE.Vector3());
  assert.ok(Math.abs(size.x - 17.3228) < 0.002);
  assert.ok(Math.abs(size.y - 22.4028) < 0.002);
  assert.ok(Math.abs(bounds.min.y) < 0.002);
  for (const x of [-4, -2, 0, 2, 4]) assert.equal(forward(x, 1.7).length, 0);
  assert.equal(forward(0, 14).length, 0, "Opening must extend above 14 m");
  assert.ok(forward(0, 14.4).length, "Arch crown must exist above the opening");
  assert.equal(forward(4, 11).length, 0);
  assert.ok(
    forward(4, 12).length,
    "Curved shoulders must narrow the high opening",
  );
  assert.ok(forward(-6, 1.7).length && forward(6, 1.7).length);
});

test("walking obstacles agree with both visible stone bases", () => {
  const collision = createCollision(archPierFootprints(arch), [], {
    minX: -30,
    maxX: 30,
    minZ: -30,
    maxZ: 30,
  });
  for (const x of [-8.3, -8.05, -6, -4.5, -4.3, 0, 4.3, 4.5, 6, 8.05, 8.3]) {
    for (const z of [-3.3, -3.05, 0, 3.05, 3.3]) {
      ray.set(new THREE.Vector3(x, 0.5, z), new THREE.Vector3(0, -1, 0));
      ray.far = 0.5;
      const visibleBase = ray.intersectObject(arch, true).length > 0;
      assert.equal(
        collision.isBlocked(x, z, 0.01),
        visibleBase,
        `Base mismatch at ${x},${z}`,
      );
    }
  }
});

test("campus places one replacement arch on paving with the correct face directions", () => {
  assert.ok(placedArch);
  assert.equal(
    loadedPaths.includes("/campus/washington-square-arch.glb"),
    false,
    "Old coarse arch must not overlap replacement",
  );
  assert.ok(Math.abs(placedArch.position.x - 19.191) < 0.001);
  assert.ok(Math.abs(placedArch.position.z + 46.167) < 0.001);
  const north = placedArch.getObjectByName("North dedication inscription");
  const south = placedArch.getObjectByName("South Washington quotation");
  assert.ok(north && south);
  const northNormal = new THREE.Vector3(0, 0, 1).transformDirection(
    north.matrixWorld,
  );
  const southNormal = new THREE.Vector3(0, 0, 1).transformDirection(
    south.matrixWorld,
  );
  assert.ok(northNormal.z < -0.8, "Dedication must face Fifth Avenue");
  assert.ok(southNormal.z > 0.8, "Quotation must face the park");
  for (const place of world.landmarks) {
    assert.equal(
      world.collision.isBlocked(place.spawn[0], place.spawn[2], 0.45),
      false,
      `${place.name} arrival blocked`,
    );
  }
});

test("a player can walk through both sides of the decorated arch", () => {
  for (const x of [-3.2, 3.2]) {
    const player = createPlayer(
      new THREE.Scene(),
      new THREE.PerspectiveCamera(58, 1.6, 0.1, 3000),
      canvas(),
      world.collision,
    );
    const start = placedArch.localToWorld(new THREE.Vector3(x, 0, 7));
    player.teleport(start.toArray(), placedArch.rotation.y);
    player.setActive(true);
    player.input("KeyW", true);
    for (let i = 0; i < 240; i++) player.update(1 / 60, i / 60);
    player.input("KeyW", false);
    const finish = placedArch.worldToLocal(player.position.clone());
    assert.ok(
      finish.z < -6,
      `Player stopped on side ${x}: ${finish.toArray()}`,
    );
    assert.ok(Math.abs(finish.x - x) < 0.05);
  }
});

const mapData = JSON.parse(
  await readFile(new URL("../src/data/map.json", import.meta.url)),
);
const stories = createStreetScenes(new THREE.Scene(), world.collision);
const dressing = createStreetDressing(
  world,
  world.collision.sampleGround,
  stories.points,
);
world.collision.addObstacles(dressing.obstacles);
const fences = createParkFences(world);
const surfaceName = (surface) =>
  surface?.name.toLowerCase().replaceAll("_", " ");
const isPaved = (surface) =>
  ["mapped walk surface", "park paving"].includes(surfaceName(surface));
const pathSamples = [];
for (const path of mapData.parkPaths) {
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1],
      b = path[i];
    const steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5);
    for (let j = 0; j <= steps; j++) {
      const x = a[0] + ((b[0] - a[0]) * j) / steps,
        z = a[1] + ((b[1] - a[1]) * j) / steps;
      if (
        isPaved(world.collision.sampleGround(x, z)) &&
        !world.collision.isBlocked(x, z, 0.42)
      )
        pathSamples.push([x, z]);
    }
  }
}
const arrivals = [...world.landmarks, ...stories.points].map((place) => {
  const p = place.spawn ?? [
    place.position[0] + 2.5,
    place.position[1],
    place.position[2] + 2.5,
  ];
  return { ...place, p, blocked: world.collision.isBlocked(p[0], p[2], 0.42) };
});
world.collision.addObstacles(fences.obstacles, { camera: false });

function withinPark(x, z) {
  let inside = false;
  const p = mapData.parkOutline;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    if (
      p[i][1] > z !== p[j][1] > z &&
      x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]
    )
      inside = !inside;
  }
  return inside;
}

test("lawn fences sit on actual lawn edges inside the park and stop walking through metal", () => {
  assert.ok(
    fences.metadata.segments.length > 500,
    "Park lawn boundaries should be covered",
  );
  assert.equal(
    fences.root.children.length,
    1,
    "Fence rods should stay batched",
  );
  for (const {
    start,
    end,
    lawnNormal: [nx, nz],
  } of fences.metadata.segments) {
    const x = (start[0] + end[0]) / 2,
      z = (start[2] + end[2]) / 2;
    assert.ok(withinPark(start[0], start[2]) && withinPark(end[0], end[2]));
    const lawn = world.collision.sampleGround(x + nx * 0.25, z + nz * 0.25);
    const path = world.collision.sampleGround(x - nx * 0.25, z - nz * 0.25);
    assert.equal(
      surfaceName(lawn),
      "park lawn",
      `Lawn missing beside fence at ${x},${z}`,
    );
    assert.ok(
      isPaved(path) || surfaceName(path) === "park edge",
      `Paving missing beside fence at ${x},${z}: ${path?.name}`,
    );
    for (const point of [start, end]) {
      const ground = world.collision.sampleGround(point[0], point[2]);
      assert.ok(
        Math.abs(point[1] - ground.y) < 0.005,
        "Fence foot must touch ground",
      );
    }
    assert.equal(
      world.collision.isBlocked(x, z, 0.05),
      true,
      "Visible metal must stop walking",
    );
  }
});

test("fences leave existing mapped paths and travel arrivals open", () => {
  assert.ok(pathSamples.length > 1000);
  let fullFootprintSamples = 0;
  const grazing = [];
  for (const [x, z] of pathSamples) {
    const fitsPaving = Array.from(
      { length: 16 },
      (_, i) => (i * Math.PI) / 8,
    ).every((angle) =>
      isPaved(
        world.collision.sampleGround(
          x + Math.cos(angle) * 0.42,
          z + Math.sin(angle) * 0.42,
        ),
      ),
    );
    if (fitsPaving) {
      fullFootprintSamples++;
      assert.equal(
        world.collision.isBlocked(x, z, 0.42),
        false,
        `Usable paved route newly blocked at ${x},${z}`,
      );
    } else if (world.collision.isBlocked(x, z, 0.42)) {
      grazing.push([x, z]);
      const openNearby = Array.from(
        { length: 16 },
        (_, i) => (i * Math.PI) / 8,
      ).some((angle) => {
        const px = x + Math.cos(angle) * 0.5,
          pz = z + Math.sin(angle) * 0.5;
        return (
          isPaved(world.collision.sampleGround(px, pz)) &&
          !world.collision.isBlocked(px, pz, 0.42)
        );
      });
      assert.ok(
        openNearby,
        `Fence cuts off paved approach near grazing source endpoint ${x},${z}`,
      );
    }
  }
  assert.ok(fullFootprintSamples > 6000);
  console.log(
    "Paved route samples with full player clearance:",
    fullFootprintSamples,
    "grazing source endpoints with open approaches:",
    JSON.stringify(grazing),
  );
  for (const place of arrivals) {
    assert.equal(
      world.collision.isBlocked(place.p[0], place.p[2], 0.42),
      place.blocked,
      `${place.name} arrival changed after fences`,
    );
    if (place.id === "arch")
      assert.equal(place.blocked, false, "Arch arrival must stay open");
  }
  console.log(
    "Arrival blocks already present before fences:",
    arrivals.filter((p) => p.blocked).map((p) => p.name),
  );
});

test("all encounters remain reachable from the arch approach on foot", () => {
  // A .75m step is smaller than the player's full diameter, so the search
  // cannot skip a thin fence between two otherwise open cell centers.
  const step = 0.75,
    minX = -200,
    maxX = 170,
    minZ = -165,
    maxZ = 215;
  const cols = Math.ceil((maxX - minX) / step) + 1,
    rows = Math.ceil((maxZ - minZ) / step) + 1;
  const visited = new Uint8Array(cols * rows),
    queue = new Int32Array(cols * rows);
  const ix = Math.round((19 - minX) / step),
    iz = Math.round((-23 - minZ) / step);
  let head = 0,
    tail = 0;
  queue[tail++] = iz * cols + ix;
  visited[queue[0]] = 1;
  const remaining = new Set(stories.points.map((p) => p.id)),
    approaches = {};
  while (head < tail && remaining.size) {
    const key = queue[head++],
      cx = key % cols,
      cz = Math.floor(key / cols);
    const x = minX + cx * step,
      z = minZ + cz * step;
    for (const point of stories.points) {
      if (
        !remaining.has(point.id) ||
        Math.hypot(x - point.position[0], z - point.position[2]) >= 4.8
      )
        continue;
      const surface = surfaceName(world.collision.sampleGround(x, z));
      if (!surface || ["park lawn", "park garden"].includes(surface)) continue;
      const position = new THREE.Vector3(
        x,
        world.collision.groundHeight(x, z),
        z,
      );
      if (
        stories.nearby(position)?.id === point.id &&
        stories.interact(position)
      ) {
        remaining.delete(point.id);
        approaches[point.id] = [x, z];
      }
    }
    for (const [dx, dz] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nx = cx + dx,
        nz = cz + dz;
      if (nx < 0 || nx >= cols || nz < 0 || nz >= rows) continue;
      const next = nz * cols + nx;
      if (visited[next]) continue;
      visited[next] = 1;
      if (
        !world.collision.isBlocked(
          minX + nx * step,
          minZ + nz * step,
          PLAYER_RADIUS,
        )
      )
        queue[tail++] = next;
    }
  }
  assert.deepEqual(
    [...remaining],
    [],
    `Unreachable encounters: ${[...remaining]}`,
  );
  console.log(
    "Reachable paved encounter approaches:",
    JSON.stringify(approaches),
    "searched cells:",
    head,
  );
});

test("low fences stop walking without collapsing the following camera, while walls still block it", () => {
  const bay = fences.metadata.segments.reduce((best, segment) => {
    const distance = Math.hypot(
      (segment.start[0] + segment.end[0]) / 2 - 19,
      (segment.start[2] + segment.end[2]) / 2 + 19,
    );
    return !best || distance < best.distance ? { segment, distance } : best;
  }, null).segment;
  const mx = (bay.start[0] + bay.end[0]) / 2,
    mz = (bay.start[2] + bay.end[2]) / 2;
  const [nx, nz] = bay.lawnNormal;
  const collision = createCollision([], world.groundMeshes, {
    minX: -300,
    maxX: 350,
    minZ: -200,
    maxZ: 400,
  });
  const camera = new THREE.PerspectiveCamera(58, 1.6, 0.1, 3000);
  const player = createPlayer(new THREE.Scene(), camera, canvas(), collision);
  player.teleport([mx - nx * 0.9, 0, mz - nz * 0.9], Math.atan2(nx, nz));
  player.setActive(true);
  player.update(1 / 60, 0);
  const cameraDistance = () =>
    Math.hypot(
      camera.position.x - player.position.x,
      camera.position.z - player.position.z,
    );
  const normalDistance = cameraDistance();
  assert.ok(
    normalDistance > 3,
    "Baseline must use the normal following distance",
  );
  collision.addObstacles(fences.obstacles, { camera: false });
  assert.equal(
    collision.isBlocked(mx, mz, 0.42),
    true,
    "Fence must remain solid for feet",
  );
  assert.equal(
    collision.isBlocked(mx, mz, 0.12, { camera: true }),
    false,
    "Raised camera must see over low fence",
  );
  player.input("KeyS", true);
  for (let i = 0; i < 48; i++) player.update(1 / 60, i / 60);
  player.input("KeyS", false);
  const clearance =
    (mx - player.position.x) * nx + (mz - player.position.z) * nz;
  assert.ok(
    clearance > 0.42,
    "Walking backwards must stop on the path side of the fence",
  );
  const fenceDistance = cameraDistance();
  assert.ok(
    Math.abs(fenceDistance - normalDistance) < 0.01,
    `Fence pulled camera from ${normalDistance} to ${fenceDistance}`,
  );
  assert.ok(
    camera.position.y > bay.start[1] + 0.75,
    "Following camera must be above the low fence",
  );
  const bx = player.position.x + nx * 2,
    bz = player.position.z + nz * 2;
  collision.addObstacles([
    [
      [bx - 0.7, bz - 0.7],
      [bx + 0.7, bz - 0.7],
      [bx + 0.7, bz + 0.7],
      [bx - 0.7, bz + 0.7],
    ],
  ]);
  assert.equal(
    collision.isBlocked(bx, bz, 0.12, { camera: true }),
    true,
    "Default building obstacle must still block the camera",
  );
  player.update(1 / 60, 2);
  const wallDistance = cameraDistance();
  assert.ok(
    wallDistance < 1.6,
    `Wall failed to bring camera forward: ${wallDistance}`,
  );
  console.log(
    "Camera regression distances:",
    JSON.stringify({
      normalDistance,
      fenceDistance,
      wallDistance,
      walkingClearance: clearance,
    }),
  );
});
