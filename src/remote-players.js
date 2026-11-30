import * as THREE from "three";
import { createCharacter, setCharacterShirt } from "./characters.js";
import { createPlayerAnimation } from "./player-animation.js";
import { addFloatingText } from "./scene-props.js";

const teleportDistanceSquared = 25;
const titleHeight = 2;

export function createRemotePlayers(scene) {
  const group = new THREE.Group();
  group.name = "Online players";
  scene.add(group);
  const peers = new Map();
  let nextPlayerNumber = 1;

  function receivePose(id, pose) {
    let peer = peers.get(id);
    if (!peer) {
      const avatar = createCharacter({ shirt: pose.shirt });
      avatar.traverse((object) => {
        if (!object.isMesh) return;
        object.castShadow = false;
        object.frustumCulled = false;
      });
      const animation = createPlayerAnimation(avatar);
      const title = addFloatingText(
        avatar,
        [`play #${nextPlayerNumber}`],
        titleHeight,
        1,
      );
      nextPlayerNumber++;
      title.frustumCulled = false;
      group.add(avatar);
      peer = {
        avatar,
        title,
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
    if (pose.shirt !== peer.pose.shirt) setCharacterShirt(avatar, pose.shirt);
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
    title.material.map.dispose();
    title.material.dispose();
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

  return { receivePose, remove, update, dispose };
}
