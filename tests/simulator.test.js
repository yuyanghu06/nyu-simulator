import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import * as THREE from "three";
import { loadCampus, CAMPUS_BOUNDS } from "../src/world.js";
import { createStreetScenes } from "../src/street-scenes.js";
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
