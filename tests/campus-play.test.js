import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import { createCampusRun, formatRunTime } from "../src/campus-run.js";
import {
  loadGameSettings,
  rebind,
  storeGameSettings,
} from "../src/game-settings.js";

test("rebinding swaps occupied keys and keeps controls and appearance after reloading", () => {
  const values = new Map([["nyu-shirt", "#e67352"]]);
  const storage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
  const settings = loadGameSettings(storage);
  assert.equal(settings.appearance.shirt, "#e67352");
  assert.ok(rebind(settings, "KeyW", "KeyF"));
  assert.equal(settings.bindings.KeyF, "KeyW");
  assert.equal(settings.bindings.KeyW, "KeyF");
  assert.equal(rebind(settings, "KeyW", "Escape"), false);
  settings.abilities.swing = true;
  storeGameSettings(settings, storage);
  const restored = loadGameSettings(storage);
  assert.deepEqual(restored, settings);
});

test("a route times only after arrival, requires each checkpoint, and cancels on reset", () => {
  const destinations = ["arch", "fountain", "kimmel", "bobst", "courant"].map(
    (id, i) => ({
      id,
      name: id,
      spawn: [i * 20, 0, 0],
    }),
  );
  const route = createCampusRun(new THREE.Scene(), destinations);
  const arrive = (i, now) =>
    route.update(new THREE.Vector3(...destinations[i].spawn), now, 0);
  route.start(false);
  arrive(2, 1000);
  assert.equal(route.state, "ready");
  arrive(0, 1200);
  assert.equal(route.state, "running");
  arrive(4, 1300);
  assert.equal(route.target.id, "fountain");
  route.cancel();
  assert.equal(route.state, "idle");
  assert.equal(route.target, null);
  route.start(false);
  destinations.forEach((_, i) => arrive(i, 2000 + i * 400));
  assert.equal(route.state, "finished");
  assert.match(route.text(), /0:01\.6/);
  assert.equal(formatRunTime(59960), "1:00.0");
});
