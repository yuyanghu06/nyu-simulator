import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import { createAtmosphere } from "../src/atmosphere.js";
import { campusSun } from "../src/campus-sun.js";

test("the lights follow Washington Square sunrise and sunset across seasons", () => {
  const winter = campusSun(new Date("2026-12-21T17:00:00Z"));
  const summer = campusSun(new Date("2026-06-21T16:00:00Z"));
  for (const [day, expectedSunset] of [
    [winter, "2026-12-21T21:32:00Z"],
    [summer, "2026-06-22T00:31:00Z"],
  ]) {
    assert.equal(day.lightsOn, false);
    assert.ok(
      Math.abs(day.sunset.getTime() - Date.parse(expectedSunset)) < 60_000,
    );
    assert.equal(campusSun(new Date(day.sunrise.getTime() - 1)).lightsOn, true);
    assert.equal(campusSun(day.sunrise).lightsOn, false);
    assert.equal(campusSun(new Date(day.sunset.getTime() - 1)).lightsOn, false);
    assert.equal(campusSun(day.sunset).lightsOn, true);
  }
});

test("an open scene can go from daytime to night and back", () => {
  const scene = new THREE.Scene();
  const renderer = { shadowMap: {} };
  const atmosphere = createAtmosphere(scene, renderer);
  const noon = new Date("2026-11-30T17:00:00Z");
  const night = new Date("2026-12-01T03:00:00Z");

  assert.equal(atmosphere.update(noon).phase, "day");
  const daylightFog = scene.fog.color.clone();
  assert.equal(atmosphere.update(night).phase, "night");
  assert.equal(atmosphere.update(night).lightsOn, true);
  assert.ok(scene.fog.color.r < daylightFog.r);
  assert.ok(scene.fog.color.b > scene.fog.color.r);
  assert.equal(atmosphere.update(noon).lightsOn, false);
  assert.ok(scene.fog.color.equals(daylightFog));
});
