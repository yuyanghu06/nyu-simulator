import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import * as THREE from "three";
import { loadCampus } from "../src/world.js";
import { createAtmosphere } from "../src/atmosphere.js";
import { PLAYER_RADIUS, PLAYER_HEIGHT } from "../src/player.js";

const context = new Proxy(
  {},
  { get: (target, key) => target[key] ?? (() => {}) },
);
globalThis.document = { createElement: () => ({ getContext: () => context }) };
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
const arch = world.root.getObjectByName("washington-square-arch");
const tree = world.root.getObjectByName("christmas-tree");

function forEachWorldVertex(root, visit) {
  const point = new THREE.Vector3(),
    instance = new THREE.Matrix4(),
    matrix = new THREE.Matrix4();
  root.updateMatrixWorld(true);
  root.traverse((mesh) => {
    if (!mesh.isMesh || !mesh.visible) return;
    const positions = mesh.geometry.attributes.position;
    for (let i = 0; i < (mesh.isInstancedMesh ? mesh.count : 1); i++) {
      if (mesh.isInstancedMesh) {
        mesh.getMatrixAt(i, instance);
        matrix.multiplyMatrices(mesh.matrixWorld, instance);
      } else matrix.copy(mesh.matrixWorld);
      for (let vertex = 0; vertex < positions.count; vertex++)
        visit(
          point.fromBufferAttribute(positions, vertex).applyMatrix4(matrix),
          mesh,
        );
    }
  });
}

test("holiday tree is grounded beneath the arch without branches intersecting its stone", () => {
  assert.ok(tree, "Loaded campus must include the holiday tree");
  const bounds = new THREE.Box3();
  let vertices = 0;
  const point = new THREE.Vector3();
  const center = tree.getWorldPosition(new THREE.Vector3());
  const adjacent = [-4, 4].map((z) => {
    const p = arch.localToWorld(new THREE.Vector3(0, 0, z));
    const surface = world.collision.sampleGround(p.x, p.z);
    assert.equal(
      surface?.name.toLowerCase().replaceAll("_", " "),
      "park paving",
    );
    return surface.y;
  });
  const ground = Math.max(...adjacent);
  assert.ok(
    Math.abs(center.y - ground) < 0.002,
    "Tree stand must match the adjoining paving level",
  );
  const support = tree.getObjectByName("Stone support seated on terrain");
  assert.ok(support, "Known map hole requires solid support beneath the stand");
  const supportBounds = new THREE.Box3();
  const centerInArch = arch.worldToLocal(center.clone());
  assert.ok(
    Math.hypot(centerInArch.x, centerInArch.z) < 0.01,
    "Tree must be centered beneath the arch",
  );
  forEachWorldVertex(tree, (worldPoint, mesh) => {
    if (mesh === support) {
      supportBounds.expandByPoint(worldPoint);
      return;
    }
    vertices++;
    bounds.expandByPoint(worldPoint);
    assert.ok(
      worldPoint.y >= ground - 0.01,
      "Tree geometry must not sink below the paving",
    );
    point.copy(worldPoint);
    arch.worldToLocal(point);
    const aboveSpring = Math.max(0, point.y - 9.754);
    const opening = Math.sqrt(4.4 ** 2 - aboveSpring ** 2);
    assert.ok(
      Number.isFinite(opening) && Math.abs(point.x) < opening,
      "Tree vertex intersects the arch opening envelope",
    );
    assert.ok(
      Math.abs(point.z) < 2.5,
      "Tree branches must fit inside the arch depth",
    );
  });
  assert.ok(vertices > 500);
  const atmosphereScene = new THREE.Scene();
  createAtmosphere(atmosphereScene, { shadowMap: {} });
  const underlay = atmosphereScene.children.find(
    (m) => m.isMesh && m.geometry.type === "PlaneGeometry",
  );
  assert.ok(underlay);
  assert.ok(
    Math.abs(supportBounds.min.y - underlay.position.y) < 0.002,
    "Support must rest on the actual terrain underlay",
  );
  assert.ok(
    Math.abs(supportBounds.max.y - bounds.min.y) < 0.002,
    "Solid support must touch the tree stand without a gap",
  );
  const size = bounds.getSize(new THREE.Vector3());
  assert.ok(Math.abs(size.y - 13.716) < 0.03, `Actual tree height ${size.y}`);
  assert.ok(
    bounds.max.y < arch.position.y + 14.326,
    "Star must stay below the arch ceiling",
  );
  console.log(
    "Measured holiday tree:",
    JSON.stringify({
      vertices,
      min: bounds.min.toArray(),
      max: bounds.max.toArray(),
      height: size.y,
      ground,
      supportMin: supportBounds.min.toArray(),
      supportMax: supportBounds.max.toArray(),
    }),
  );
});

test("holiday tree stops feet and camera while both side lanes and all arrivals stay open", () => {
  assert.ok(tree);
  const center = tree.getWorldPosition(new THREE.Vector3());
  assert.equal(
    world.collision.isBlocked(center.x, center.z, PLAYER_RADIUS),
    true,
    "Player must not walk through the tree",
  );
  assert.equal(
    world.collision.isBlocked(center.x, center.z, 0.12, { camera: true }),
    true,
    "Tree must remain solid to the camera",
  );
  for (const x of [-3.2, 3.2]) {
    for (let z = -7; z <= 7; z += 0.25) {
      const p = arch.localToWorld(new THREE.Vector3(x, 0, z));
      const floor = world.collision.groundHeight(p.x, p.z);
      if (Math.abs(z) <= 4)
        assert.ok(
          Math.abs(floor - 0.725) < 0.01,
          "Arch side lane must have continuous paving",
        );
      assert.equal(
        world.collision.isBlocked(p.x, p.z, PLAYER_RADIUS, {
          bottom: floor,
          top: floor + PLAYER_HEIGHT,
        }),
        false,
        `Tree blocks side lane ${x},${z}`,
      );
    }
  }
  for (const place of world.landmarks)
    assert.equal(
      world.collision.isBlocked(place.spawn[0], place.spawn[2], PLAYER_RADIUS, {
        bottom: place.spawn[1],
        top: place.spawn[1] + PLAYER_HEIGHT,
      }),
      false,
      `${place.name} arrival blocked`,
    );
});
