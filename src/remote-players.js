import * as THREE from "three";
import { createCampusAvatar, setCharacterAppearance } from "./characters.js";
import {
  campusAppearancePalettes,
  readCampusAppearance,
} from "./character-appearance.js";
import { createPlayerAnimation } from "./player-animation.js";
import { addFloatingText } from "./scene-props.js";

const teleportDistanceSquared = 25;
const titleHeight = 2;

function addTitle(avatar, label) {
  const title = addFloatingText(avatar, [label], titleHeight, 1);
  title.frustumCulled = false;
  return title;
}

function removeTitle(title) {
  title.removeFromParent();
  title.material.map.dispose();
  title.material.dispose();
}

export function createRemotePlayers(scene) {
  const group = new THREE.Group();
  group.name = "Online players";
  scene.add(group);
  const peers = new Map();
  let nextPlayerNumber = 1;

  function receivePose(id, pose) {
    let peer = peers.get(id);
    const appearance = readCampusAppearance({
      ...pose.appearance,
      shirt: pose.shirt,
    });
    if (!peer) {
      const avatar = createCampusAvatar(pose.shirt);
      avatar.traverse((object) => {
        if (!object.isMesh) return;
        object.castShadow = false;
        object.frustumCulled = false;
      });
      const animation = createPlayerAnimation(avatar);
      const fallbackTitle = `play #${nextPlayerNumber++}`;
      const title = addTitle(avatar, pose.name || fallbackTitle);
      setCharacterAppearance(avatar, appearance);
      group.add(avatar);
      peer = {
        avatar,
        title,
        fallbackTitle,
        appearance,
        animation,
        target: new THREE.Vector3(pose.x, pose.y, pose.z),
        pose,
      };
      avatar.position.copy(peer.target);
      avatar.rotation.y = pose.facing;
      peers.set(id, peer);
      return;
    }

    const { avatar, target, animation } = peer;
    target.set(pose.x, pose.y, pose.z);
    if (avatar.position.distanceToSquared(target) > teleportDistanceSquared) {
      avatar.position.copy(target);
      avatar.rotation.y = pose.facing;
      animation.reset();
    }
    if (
      Object.keys(campusAppearancePalettes).some(
        (key) => appearance[key] !== peer.appearance[key],
      )
    ) {
      setCharacterAppearance(avatar, appearance);
      peer.appearance = appearance;
    }
    if (pose.name !== peer.pose.name) {
      removeTitle(peer.title);
      peer.title = addTitle(avatar, pose.name || peer.fallbackTitle);
    }
    peer.pose = pose;
  }

  function remove(id) {
    const peer = peers.get(id);
    if (!peer) return;
    peers.delete(id);
    const { avatar, title } = peer;
    group.remove(avatar);
    avatar.traverse((object) => {
      if (object.isMesh) object.geometry.dispose();
    });
    removeTitle(title);
  }

  function update(dt, time) {
    const blend = 1 - Math.exp(-15 * dt);
    for (const { avatar, target, animation, pose } of peers.values()) {
      const { x, z } = avatar.position;
      avatar.position.lerp(target, blend);
      const angle = pose.facing - avatar.rotation.y;
      avatar.rotation.y += Math.atan2(Math.sin(angle), Math.cos(angle)) * blend;
      animation.update(dt, time, {
        speed: pose.speed,
        traveled: Math.hypot(avatar.position.x - x, avatar.position.z - z),
        grounded: pose.grounded,
        velocityY: pose.velocityY,
      });
    }
  }

  function dispose() {
    for (const id of peers.keys()) remove(id);
    scene.remove(group);
  }

  return {
    receivePose,
    remove,
    update,
    dispose,
    setVisible(visible) {
      group.visible = visible;
    },
  };
}
