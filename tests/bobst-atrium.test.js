import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { PLAYER_RADIUS } from "../src/player.js";
import {
  advance,
  loadTestCampus,
  makeTestPlayer,
} from "./campus-test-fixture.js";

const { world } = await loadTestCampus();

test("the Bobst arrival leads through one walkable doorway and back to the sidewalk", () => {
  const { player, camera } = makeTestPlayer(world.collision);
  const bobst = world.landmarks.find((p) => p.id === "bobst");
  const room = world.bobstAtrium.root;
  const toWorld = (x, z) => room.localToWorld(new THREE.Vector3(x, 0, z));
  const localPosition = () => room.worldToLocal(player.position.clone());
  player.teleport(bobst.spawn, bobst.arrivalYaw);
  const arrival = localPosition();
  assert.ok(arrival.z < -32, "Bobst's map arrival must be on the sidewalk");

  player.input("KeyW", true);
  advance(player, 3);
  player.input("KeyW", false);
  assert.ok(localPosition().z > -26, "Could not walk through the open bay");
  const floor = world.collision.sampleGround(
    player.position.x,
    player.position.z,
  );
  assert.equal(floor?.name, "Bobst atrium floor");
  assert.ok(Math.abs(player.position.y - floor.y) < 0.01);

  player.input("KeyS", true);
  advance(player, 3.4);
  player.input("KeyS", false);
  assert.ok(localPosition().z < -32, "Could not return to the sidewalk");

  player.teleport(toWorld(0, -35).toArray(), bobst.arrivalYaw);
  player.input("KeyW", true);
  advance(player, 3);
  player.input("KeyW", false);
  assert.ok(localPosition().z < -32, "Walked through a closed Bobst bay");
  const blockedAt = (x, z) => {
    const point = toWorld(x, z);
    return world.collision.isBlocked(point.x, point.z, PLAYER_RADIUS);
  };
  assert.ok(blockedAt(24, 0), "The side of the atrium must be solid");
  assert.ok(blockedAt(-11, -13.1), "A lounge table must block walking");
  assert.ok(!blockedAt(0, -7), "The lounge aisle must stay clear");

  player.teleport([19, 0.76, -23]);
  player.update(1 / 60, 1);
  assert.equal(player.avatar.visible, true);
  assert.ok(camera.position.y > player.position.y + 1.5);
  assert.ok(camera.position.z > player.position.z);
});
