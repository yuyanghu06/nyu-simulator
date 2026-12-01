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

function installTitleCanvas(t) {
  const titles = [];
  const existingDocument = globalThis.document;
  t.after(() => {
    if (existingDocument) globalThis.document = existingDocument;
    else delete globalThis.document;
  });
  globalThis.document = {
    createElement(type) {
      assert.equal(type, "canvas");
      const fills = [];
      const context = {
        fillText(text) {
          const fill = { text, color: this.fillStyle };
          fills.push(fill);
          titles.push(fill);
        },
      };
      return { getContext: () => context, fills };
    },
  };
  return titles;
}

test("remote avatars appear at the current pose, smooth nearby changes, and snap on map travel", (t) => {
  const titles = installTitleCanvas(t);
  const scene = new THREE.Scene();
  const players = createRemotePlayers(scene);
  const group = scene.children[0];

  players.receivePose("visitor", standing);
  const [avatar] = group.children;
  const title = avatar.children.find((part) => part.isSprite);
  assert.deepEqual(avatar.position.toArray(), [18, 0.73, -24]);
  assert.deepEqual(titles, [{ text: "play #1", color: "#fff" }]);
  assert.equal(title.material.transparent, true);
  assert.equal(title.material.depthTest, true);
  assert.ok(title.position.y > 1.85);
  avatar.traverse((object) => {
    if (object.isMesh || object.isSprite)
      assert.equal(object.frustumCulled, false);
  });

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
  assert.equal(title.parent, avatar);
  assert.equal(
    title.getWorldPosition(new THREE.Vector3()).y,
    avatar.position.y + title.position.y,
  );

  players.receivePose("visitor", { ...standing, x: -90, z: 84, facing: 0 });
  assert.deepEqual(avatar.position.toArray(), [-90, 0.73, 84]);
  assert.equal(avatar.rotation.y, 0);
  assert.equal(group.children.length, 1);
  assert.equal(title.getWorldPosition(new THREE.Vector3()).x, -90);
  assert.equal(titles.length, 1, "Pose updates keep the existing title");
});

test("numbered titles stay with each peer and release their resources when the peer leaves", (t) => {
  const titles = installTitleCanvas(t);
  const scene = new THREE.Scene();
  const players = createRemotePlayers(scene);
  const group = scene.children[0];
  players.receivePose("departing", standing);
  players.receivePose("remaining", { ...standing, x: 21 });
  const [departing, remaining] = group.children;
  const { geometry, material } = departing.userData.torso;
  const departedTitle = departing.children.find((part) => part.isSprite);
  const remainingTitle = remaining.children.find((part) => part.isSprite);
  const recordDisposal = (resource) => {
    const observe = t.mock.fn();
    resource.addEventListener("dispose", observe);
    return observe.mock;
  };
  const geometryDisposal = recordDisposal(geometry);
  const materialDisposal = recordDisposal(material);
  const titleGeometryDisposal = recordDisposal(departedTitle.geometry);
  const titleMaterialDisposal = recordDisposal(departedTitle.material);
  const titleTextureDisposal = recordDisposal(departedTitle.material.map);

  players.remove("departing");
  assert.deepEqual(group.children, [remaining]);
  assert.equal(departing.parent, null);
  assert.equal(geometryDisposal.callCount(), 1);
  assert.equal(materialDisposal.callCount(), 0);
  assert.equal(titleGeometryDisposal.callCount(), 0);
  assert.equal(titleMaterialDisposal.callCount(), 1);
  assert.equal(titleTextureDisposal.callCount(), 1);
  assert.equal(remaining.userData.torso.material, material);
  assert.equal(remainingTitle.material.map.image.fills[0].text, "play #2");
  players.receivePose("newcomer", standing);
  assert.deepEqual(
    titles.map(({ text }) => text),
    ["play #1", "play #2", "play #3"],
  );

  players.dispose();
  assert.equal(scene.children.length, 0);
  assert.equal(group.children.length, 0);
});

test("online players see the selected avatar when joining and when it changes without movement", (t) => {
  installTitleCanvas(t);
  const scene = new THREE.Scene();
  const players = createRemotePlayers(scene);
  const group = scene.children[0];
  const female = { ...standing, appearance: { avatar: "female" } };
  players.receivePose("visitor", female);
  const [avatar] = group.children;
  const { faces, leftLeg } = avatar.userData;
  const title = avatar.children.find((part) => part.isSprite);
  assert.deepEqual(
    faces.map(({ face }) => face.visible),
    [false, true],
    "The selected head is already visible when the player joins",
  );

  players.receivePose("visitor", standing);
  assert.deepEqual(
    faces.map(({ face }) => face.visible),
    [true, false],
    "A packet with no avatar selection uses the existing avatar",
  );
  players.receivePose("visitor", female);
  assert.deepEqual(
    faces.map(({ face }) => face.visible),
    [false, true],
  );
  assert.equal(group.children[0], avatar);
  assert.equal(avatar.userData.leftLeg, leftLeg);
  assert.equal(title.parent, avatar);
  assert.deepEqual(avatar.position.toArray(), [
    standing.x,
    standing.y,
    standing.z,
  ]);
  players.dispose();
});
