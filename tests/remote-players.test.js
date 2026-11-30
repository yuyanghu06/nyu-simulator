import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { createRemotePlayers } from "../src/remote-players.js";

const standing = {
  x: 18,
  y: 0.73,
  z: -24,
  facing: Math.PI - 0.02,
  speed: 0,
  grounded: true,
  velocityY: 0,
  shirt: "#7a43d1",
};

test("remote avatars appear at the current pose, smooth nearby changes, and snap on map travel", () => {
  const scene = new THREE.Scene();
  const players = createRemotePlayers(scene);
  const group = scene.children[0];

  players.receivePose("visitor", standing);
  const [avatar] = group.children;
  assert.deepEqual(avatar.position.toArray(), [18, 0.73, -24]);

  const jump = {
    ...standing,
    x: 19,
    y: 1.35,
    facing: -Math.PI + 0.02,
    speed: 3.6,
    grounded: false,
    velocityY: 3,
  };
  players.receivePose("visitor", jump);
  assert.equal(avatar.position.x, standing.x);
  players.update(1 / 60, 1 / 60);
  assert.ok(avatar.position.x > standing.x && avatar.position.x < jump.x);
  assert.ok(avatar.position.y > standing.y && avatar.position.y < jump.y);
  assert.ok(avatar.rotation.y > standing.facing, "Face the nearest direction");

  players.receivePose("visitor", { ...standing, x: -90, z: 84, facing: 0 });
  assert.deepEqual(avatar.position.toArray(), [-90, 0.73, 84]);
  assert.equal(avatar.rotation.y, 0);
  assert.equal(group.children.length, 1);
});

test("removing a departed player releases their geometry and preserves shared materials", () => {
  const scene = new THREE.Scene();
  const players = createRemotePlayers(scene);
  const group = scene.children[0];
  players.receivePose("departing", standing);
  players.receivePose("remaining", { ...standing, x: 21 });
  const [departing, remaining] = group.children;
  const { geometry, material } = departing.userData.torso;
  let geometryDisposals = 0;
  let materialDisposals = 0;
  geometry.addEventListener("dispose", () => geometryDisposals++);
  material.addEventListener("dispose", () => materialDisposals++);

  players.remove("departing");
  assert.deepEqual(group.children, [remaining]);
  assert.equal(departing.parent, null);
  assert.equal(geometryDisposals, 1);
  assert.equal(materialDisposals, 0);
  assert.equal(remaining.userData.torso.material, material);

  players.dispose();
  assert.equal(scene.children.length, 0);
  assert.equal(group.children.length, 0);
});
