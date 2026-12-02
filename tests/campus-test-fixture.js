import { readFile } from "node:fs/promises";
import * as THREE from "three";
import { loadCampus } from "../src/world.js";
import { createStreetScenes } from "../src/street-scenes.js";
import { createStreetDressing } from "../src/street-dressing.js";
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

export async function loadTestCampus() {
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
  const dressing = createStreetDressing(
    world,
    world.collision.sampleGround,
    stories.points,
  );
  world.collision.addObstacles(dressing.obstacles);
  return { scene, world, stories, dressing };
}

export function makeTestPlayer(collision) {
  const camera = new THREE.PerspectiveCamera(58, 1.6, 0.1, 3000);
  const player = createPlayer(new THREE.Scene(), camera, canvas(), collision);
  player.setActive(true);
  return { player, camera };
}
export function advance(player, seconds, time = 0) {
  for (let i = 0; i < seconds * 60; i++) player.update(1 / 60, time + i / 60);
}
