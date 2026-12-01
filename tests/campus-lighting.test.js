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

test("NYU buildings turn off at 10 p.m. New York time in winter and summer", () => {
  for (const [cutoff, midnight] of [
    ["2026-12-01T03:00:00Z", "2026-12-01T05:00:00Z"],
    ["2026-06-22T02:00:00Z", "2026-06-22T04:00:00Z"],
  ]) {
    const before = campusSun(new Date(Date.parse(cutoff) - 1));
    assert.equal(before.lightsOn, true);
    assert.equal(before.buildingLightsOn, true);
    for (const time of [cutoff, midnight]) {
      const after = campusSun(new Date(time));
      assert.equal(after.lightsOn, true);
      assert.equal(after.buildingLightsOn, false);
    }
    const { sunrise, sunset } = campusSun(new Date(midnight));
    assert.equal(
      campusSun(new Date(sunrise.getTime() - 1)).buildingLightsOn,
      false,
    );
    assert.equal(campusSun(sunrise).lightsOn, false);
    assert.equal(
      campusSun(new Date(sunset.getTime() - 1)).buildingLightsOn,
      false,
    );
    assert.equal(campusSun(sunset).buildingLightsOn, true);
  }
});
