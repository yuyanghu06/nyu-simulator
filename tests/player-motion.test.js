import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { createPlayer } from "../src/player.js";
import { createPlayerCamera } from "../src/player-camera.js";

function makePlayer({ blocked = () => false, settings } = {}) {
  const document = new EventTarget();
  document.pointerLockElement = null;
  document.exitPointerLock = () => {
    document.pointerLockElement = null;
    document.dispatchEvent(new Event("pointerlockchange"));
  };
  globalThis.document = document;
  globalThis.window = new EventTarget();
  const canvas = new EventTarget();
  canvas.dataset = {};
  canvas.focus = () => {};
  canvas.setPointerCapture = () => {};
  canvas.requestPointerLock = () => {
    document.pointerLockElement = canvas;
    document.dispatchEvent(new Event("pointerlockchange"));
    return Promise.resolve();
  };
  const camera = new THREE.PerspectiveCamera(58, 1.6, 0.1, 3000);
  const player = createPlayer(
    new THREE.Scene(),
    camera,
    canvas,
    {
      isBlocked: blocked,
      groundHeight: () => 0.76,
    },
    { settings },
  );
  player.setActive(true);
  let time = 0;
  const advance = (seconds, fps = 60, sample = () => {}) => {
    const frames = Math.round(seconds * fps);
    for (let i = 0; i < frames; i++) {
      time += 1 / fps;
      player.update(1 / fps, time);
      sample();
    }
  };
  advance(0.5);
  return { player, camera, canvas, document, advance };
}

function pose(player) {
  return ["leftLeg", "rightLeg", "leftArm", "rightArm"].flatMap((part) => {
    const node = player.avatar.userData[part];
    return [node.rotation.x, node.rotation.y, node.rotation.z];
  });
}
const difference = (a, b) =>
  Math.max(...a.map((value, i) => Math.abs(value - b[i])));
const headingDifference = (a, b) =>
  Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

function poseRange(fixture, seconds) {
  const values = [];
  fixture.advance(seconds, 60, () =>
    values.push(fixture.player.avatar.userData.leftLeg.rotation.x),
  );
  return Math.max(...values) - Math.min(...values);
}

test("walking eases up to speed and brakes promptly without an abrupt pose reset", () => {
  const { player, advance } = makePlayer();
  player.input("KeyW", true);
  const origin = player.position.clone();
  advance(1 / 60);
  const firstStep = origin.distanceTo(player.position);
  advance(0.5);
  const cruising = player.position.clone();
  advance(1 / 60);
  assert.ok(
    firstStep > 0 && firstStep < cruising.distanceTo(player.position) * 0.8,
    "Start should ease into the normal walking speed",
  );
  const beforeRelease = pose(player);
  player.input("KeyW", false);
  const released = player.position.clone();
  advance(1 / 60);
  assert.ok(
    difference(beforeRelease, pose(player)) < 0.25,
    "Releasing movement snapped the limbs",
  );
  advance(0.7);
  assert.ok(
    released.distanceTo(player.position) < 0.4,
    "Braking drifts too far",
  );
  assert.ok(
    Math.abs(player.avatar.userData.leftLeg.rotation.x) < 0.1,
    "Legs did not return to a standing pose",
  );
});

test("diagonal movement stays the same speed and distance is consistent across frame rates", () => {
  function travel(fps, diagonal = false) {
    const { player, advance } = makePlayer();
    const start = player.position.clone();
    player.input("KeyW", true);
    if (diagonal) player.input("KeyD", true);
    advance(2, fps);
    return start.distanceTo(player.position);
  }
  const straight = travel(60);
  assert.ok(
    Math.abs(travel(60, true) - straight) < 0.04,
    "Diagonal travel is faster",
  );
  assert.ok(
    Math.abs(travel(30) - travel(120)) < 0.12,
    "Frame rate changes walking distance noticeably",
  );
});

test("body turns smoothly toward travel and keeps its heading after stopping", () => {
  const { player, advance } = makePlayer();
  const before = player.avatar.rotation.y;
  player.input("KeyA", true);
  advance(1 / 60);
  const first = player.avatar.rotation.y;
  assert.ok(
    headingDifference(first, before) > 0.001,
    "Body did not start turning",
  );
  assert.ok(
    headingDifference(first, before) < 0.7,
    "Body snapped to the travel direction",
  );
  advance(0.8);
  player.input("KeyA", false);
  advance(0.7);
  const stopped = player.avatar.rotation.y;
  assert.ok(
    headingDifference(stopped, -Math.PI / 2) < 0.15,
    "Body lost its left-facing heading",
  );
  advance(1);
  assert.ok(
    headingDifference(stopped, player.avatar.rotation.y) < 0.02,
    "Idle reset the facing direction",
  );
});

test("idle has subtle body motion while standing on the same ground point", () => {
  const { player, advance } = makePlayer();
  const start = player.position.clone();
  const snapshot = () => {
    const values = [];
    player.avatar.traverse((node) =>
      values.push(
        node.position.x,
        node.position.y,
        node.position.z,
        node.rotation.x,
        node.rotation.y,
        node.rotation.z,
      ),
    );
    return values;
  };
  const before = snapshot();
  let max = 0;
  advance(2, 60, () => {
    max = Math.max(max, difference(before, snapshot()));
  });
  assert.ok(max > 0.002, "Idle character is completely frozen");
  assert.ok(max < 0.2, "Idle movement is too large for a standing character");
  assert.ok(
    start.distanceTo(player.position) < 0.001,
    "Idle animation moved the actual player",
  );
});

test("walking into a wall settles the feet instead of walking in place", () => {
  const fixture = makePlayer({ blocked: (_x, z) => z < -23.7 });
  fixture.player.input("KeyW", true);
  fixture.advance(2);
  const start = fixture.player.position.clone();
  const range = poseRange(fixture, 1);
  assert.ok(
    start.distanceTo(fixture.player.position) < 0.001,
    "Fixture failed to stop the player at the wall",
  );
  assert.ok(range < 0.08, `Blocked feet keep cycling: ${range}`);
});

test("running has a stronger gait and blends back into walking", () => {
  const fixture = makePlayer();
  fixture.player.input("KeyW", true);
  fixture.advance(0.7);
  const walking = poseRange(fixture, 1);
  fixture.player.input("ShiftLeft", true);
  const beforeRun = pose(fixture.player);
  fixture.advance(1 / 60);
  assert.ok(
    difference(beforeRun, pose(fixture.player)) < 0.35,
    "Run transition snapped the limbs",
  );
  fixture.advance(0.7);
  const running = poseRange(fixture, 1);
  assert.ok(
    running > walking * 1.15,
    "Run gait is indistinguishable from walking",
  );
  fixture.player.input("ShiftLeft", false);
  fixture.advance(0.7);
  assert.ok(
    poseRange(fixture, 1) < running * 0.95,
    "Run gait did not blend back to walking",
  );
});

test("jumping uses an airborne pose, lands, and holding jump does not repeatedly bounce", () => {
  const { player, advance } = makePlayer();
  const standing = pose(player);
  const floor = player.position.y;
  player.input("Space", true);
  advance(0.2);
  assert.ok(
    player.position.y > floor + 0.4,
    "Jump did not rise above the ground",
  );
  assert.ok(
    difference(standing, pose(player)) > 0.08,
    "Airborne pose is indistinguishable from idle",
  );
  advance(1.2);
  assert.ok(
    Math.abs(player.position.y - floor) < 0.01,
    "Holding jump caused another bounce after landing",
  );
  assert.ok(
    Math.abs(player.avatar.userData.leftLeg.rotation.x) < 0.15,
    "Landing did not settle the leg pose",
  );
  player.input("Space", false);
  player.input("Space", true);
  advance(0.2);
  assert.ok(
    player.position.y > floor + 0.4,
    "Releasing and pressing jump should allow another jump",
  );
});

test("pause stops movement immediately and resuming does not reuse held inputs", () => {
  const { player, advance } = makePlayer();
  player.input("KeyW", true);
  advance(0.5);
  player.setActive(false);
  const paused = player.position.clone();
  advance(1);
  assert.ok(
    paused.distanceTo(player.position) < 0.001,
    "Player drifted while paused",
  );
  player.setActive(true);
  advance(0.5);
  assert.ok(
    paused.distanceTo(player.position) < 0.001,
    "Resuming kept a stale movement key",
  );
});

test("repeated chess seating restores the walking rig and the approach position", () => {
  const { player, advance } = makePlayer();
  const approach = player.position.toArray();
  const yaw = player.yaw;
  const leg = player.avatar.userData.leftLeg;
  const [thigh, shoe] = leg.children;
  const shoePosition = shoe.position.clone();

  for (let match = 0; match < 2; match++) {
    player.setActive(false);
    player.sit([23, 0.76, -22], 0.4);
    advance(0.5);
    assert.deepEqual(player.position.toArray(), [23, 0.76, -22]);
    assert.equal(leg.rotation.x, -1.4);
    assert.equal(shoe.parent.parent, leg);

    player.stand();
    assert.deepEqual(player.position.toArray(), approach);
    assert.equal(player.yaw, yaw);
    assert.deepEqual(leg.children, [thigh, shoe]);
    assert.equal(thigh.scale.y, 1);
    assert.ok(shoe.position.equals(shoePosition));
  }

  player.setActive(true);
  player.input("KeyW", true);
  advance(0.5);
  assert.ok(player.position.z < approach[2] - 1);
});

test("captured mouse turns the view without a held button and unlock clears movement", () => {
  const { player, canvas, document, advance } = makePlayer();
  canvas.dispatchEvent(
    Object.assign(new Event("pointerdown"), { pointerType: "mouse" }),
  );
  assert.equal(
    document.pointerLockElement,
    canvas,
    "World click did not request mouse capture",
  );
  const before = player.yaw;
  const beforeFacing = player.avatar.rotation.y;
  document.dispatchEvent(
    Object.assign(new Event("mousemove"), { movementX: 45, movementY: 8 }),
  );
  advance(0.2);
  assert.ok(
    Math.abs(player.yaw - before) > 0.05,
    "Captured mouse requires a held button to turn",
  );
  assert.ok(
    headingDifference(player.avatar.rotation.y, beforeFacing) > 0.03,
    "Captured mouse did not steer the idle character facing",
  );
  player.input("KeyW", true);
  advance(0.3);
  document.exitPointerLock();
  const stopped = player.position.clone();
  advance(0.3);
  assert.ok(
    stopped.distanceTo(player.position) < 0.001,
    "Unlock left a movement key active",
  );
  canvas.dispatchEvent(
    Object.assign(new Event("pointerdown"), { pointerType: "mouse" }),
  );
  player.setActive(false);
  assert.equal(
    document.pointerLockElement,
    null,
    "Pausing must release mouse capture",
  );
  const releasedYaw = player.yaw;
  document.dispatchEvent(
    Object.assign(new Event("mousemove"), { movementX: 50, movementY: 0 }),
  );
  assert.equal(player.yaw, releasedYaw, "Free cursor should not turn the game");
});

test("touch look still drags without requesting desktop mouse capture", () => {
  const { player, canvas, document } = makePlayer();
  const before = player.yaw;
  canvas.dispatchEvent(
    Object.assign(new Event("pointerdown"), {
      pointerType: "touch",
      pointerId: 1,
      clientX: 100,
      clientY: 100,
    }),
  );
  canvas.dispatchEvent(
    Object.assign(new Event("pointermove"), {
      pointerType: "touch",
      pointerId: 1,
      clientX: 150,
      clientY: 100,
    }),
  );
  assert.ok(
    Math.abs(player.yaw - before) > 0.05,
    "Touch drag did not turn the view",
  );
  assert.equal(
    document.pointerLockElement,
    null,
    "Touch requested desktop mouse capture",
  );
  canvas.dispatchEvent(new Event("pointerup"));
  const released = player.yaw;
  canvas.dispatchEvent(
    Object.assign(new Event("pointermove"), { clientX: 180, clientY: 100 }),
  );
  assert.equal(player.yaw, released, "Look continues after touch release");
});

test("arrows assigned to explicit actions do not also move or turn the player", () => {
  const { player, advance } = makePlayer({
    settings: { bindings: { KeyB: "ArrowUp", KeyF: "ArrowLeft" } },
  });
  function press(type, code) {
    const event = new Event(type, { cancelable: true });
    Object.defineProperty(event, "code", { value: code });
    window.dispatchEvent(event);
  }
  const origin = player.position.clone();
  const yaw = player.yaw;
  press("keydown", "ArrowUp");
  press("keydown", "ArrowLeft");
  advance(0.5);
  press("keyup", "ArrowUp");
  press("keyup", "ArrowLeft");
  assert.ok(player.position.distanceTo(origin) < 0.01);
  assert.equal(player.yaw, yaw);
  press("keydown", "ArrowDown");
  advance(0.5);
  press("keyup", "ArrowDown");
  assert.ok(player.position.distanceTo(origin) > 0.9);
});

test("fountain swimming gives the camera its full follow distance inside the basin", () => {
  const basin = [];
  const camera = new THREE.PerspectiveCamera();
  const column = {
    isBlocked: (_x, _z, _radius, { ignorePolygon }) => ignorePolygon !== basin,
  };
  const view = createPlayerCamera(camera, column);
  const position = new THREE.Vector3();
  view.update(position, 0, "walk");
  assert.ok(camera.position.z < 0.5);
  view.update(position, 0, "swim", basin);
  assert.ok(camera.position.z > 4);
});
