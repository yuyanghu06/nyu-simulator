import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import * as THREE from "three";
import { addSurfaceDetail } from "../src/surface-detail.js";
import { CAMPUS_BOUNDS, loadCampus } from "../src/world.js";

const canvasContext = new Proxy({}, { get: () => () => {} });
globalThis.document = {
  createElement: () => ({ getContext: () => canvasContext }),
};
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
globalThis.fetch = async (input) => {
  const path = new URL(
    typeof input === "string" ? input : input.url,
    "http://campus.test",
  ).pathname;
  return new Response(
    await readFile(new URL(`../public${path}`, import.meta.url)),
  );
};

const world = await loadCampus(new THREE.Scene());
world.root.updateMatrixWorld(true);

test("Washington Square South fills the reported curb gaps and preserves the ramp", () => {
  const retainingFace = world.root.getObjectByName(
    "Washington Square South retaining face",
  );
  assert.ok(retainingFace?.isMesh, "Missing sidewalk retaining face");
  const surfaces = [...world.groundMeshes, retainingFace];

  // Camera and pixel coordinates fitted to the reported gameplay view.
  const camera = new THREE.Vector3(1.86048, 1.9476, 101.3191);
  const yaw = 1.35734;
  const pitch = 0.07428;
  const forward = new THREE.Vector3(
    Math.sin(yaw) * Math.cos(pitch),
    -Math.sin(pitch),
    Math.cos(yaw) * Math.cos(pitch),
  );
  const right = new THREE.Vector3(-Math.cos(yaw), 0, Math.sin(yaw));
  const up = right.clone().cross(forward);
  const pixels = [
    [350, 411],
    [475, 380],
    [645, 340],
    [1050, 267],
    [160, 430],
  ];
  for (const [x, y] of pixels) {
    const direction = forward
      .clone()
      .addScaledVector(right, (x - 920.054) / 1294.2)
      .addScaledVector(up, (272.599 - y) / 1294.2)
      .normalize();
    const ray = new THREE.Raycaster(camera, direction, 0.1, 100);
    const [hit] = ray.intersectObjects(surfaces, false);
    assert.ok(
      hit?.object === retainingFace,
      `Open curb gap at pixel ${x}, ${y}`,
    );
  }

  for (const [x, z, y] of [
    [9.033, 98.736, 0.181],
    [9.631, 97.813, 0.393],
    [10.392, 96.638, 0.644],
  ]) {
    const surface = world.collision.sampleGround(x, z);
    assert.equal(surface?.name, "Mapped_walk_surface", "Missing ramp pavement");
    assert.ok(
      Math.abs(surface.y - y) < 0.02,
      `Changed ramp grade at ${x}, ${z}`,
    );
  }
});

test("Fifth Avenue has mapped road and frontages beyond the walking limits", () => {
  const roads = world.groundMeshes.filter(
    (mesh) => mesh.visible && /road/i.test(mesh.name),
  );
  const down = new THREE.Vector3(0, -1, 0);
  const centers = [
    [112, -214],
    [129, -248],
    [169, -320],
    [241, -450],
  ];
  for (const [x, z] of centers) {
    const ray = new THREE.Raycaster(new THREE.Vector3(x, 5, z), down, 0, 6);
    const [hit] = ray.intersectObjects(roads, false);
    assert.ok(
      hit && Math.abs(hit.point.y - 0.02) < 0.05,
      `Missing road at ${x}, ${z}`,
    );
    assert.ok(
      world.collision.isBlocked(x, z),
      "Scenery changed the walkable bounds",
    );
  }

  const originalStreet = world.root.getObjectByName("streets-parks");
  function surfaceAt(x, z) {
    const ray = new THREE.Raycaster(new THREE.Vector3(x, 5, z), down, 0, 6);
    return ray.intersectObjects(world.groundMeshes, false)[0];
  }
  const sidewalk = surfaceAt(103.75, -171.47);
  assert.equal(sidewalk?.object.parent.name, "fifth-avenue-sidewalk");
  assert.equal(sidewalk.object.name, "Mapped_walk_surface");
  const originalSidewalk = originalStreet.getObjectByName(
    "Mapped_walk_surface",
  );
  addSurfaceDetail([sidewalk.object, originalSidewalk]);
  assert.ok(sidewalk.object.material.map, "Missing sidewalk texture");
  assert.equal(sidewalk.object.material.map, originalSidewalk.material.map);
  assert.ok(
    sidewalk.object.material.color.equals(originalSidewalk.material.color),
  );
  assert.ok(Math.abs(sidewalk.point.y - 0.158) < 0.001);

  const crossing = surfaceAt(85.4531, -166.39);
  assert.equal(
    crossing?.object,
    originalStreet.getObjectByName("Mapped_crossing_surface"),
    "The nearby crosswalk should remain on its original surface",
  );
  assert.ok(Math.abs(crossing.point.y - 0.028) < 0.001);

  const walls = [];
  world.root.traverse((mesh) => {
    if (mesh.isMesh && mesh.visible && mesh.name === "wall") walls.push(mesh);
  });
  const roadCenter = new THREE.Vector3(129, 1.8, -248);
  const acrossRoad = new THREE.Vector3(0.843, 0, 0.538).normalize();
  for (const side of [-1, 1]) {
    const ray = new THREE.Raycaster(
      roadCenter,
      acrossRoad.clone().multiplyScalar(side),
      0,
      25,
    );
    const [hit] = ray.intersectObjects(walls, false);
    assert.ok(
      hit && hit.point.z < CAMPUS_BOUNDS.minZ,
      `Missing building frontage on side ${side} of Fifth Avenue`,
    );
  }
});
