import * as THREE from "three";
import {
  createCampusAvatar,
  poseSeated,
  setCharacterShirt,
} from "./characters.js";
import { createPlayerInput } from "./player-input.js";
import { createPlayerAnimation } from "./player-animation.js";
import { PLAYER_HEIGHT } from "./collision.js";

export { PLAYER_HEIGHT };

// Clear the whole animated model, including shoes at full sprint.
export const PLAYER_RADIUS = 0.645;
const stepHeight = 0.26;

function createFootClearance(avatar, collision) {
  const shoes = [
    avatar.userData.leftLeg.children[1],
    avatar.userData.rightLeg.children[1],
  ];
  for (const shoe of shoes) shoe.geometry.computeBoundingBox();
  const corner = new THREE.Vector3();
  return (floor) => {
    let lift = 0;
    for (const shoe of shoes) {
      const { min, max } = shoe.geometry.boundingBox;
      shoe.updateWorldMatrix(true, false);
      for (const x of [min.x, max.x]) {
        for (const z of [min.z, max.z]) {
          corner.set(x, min.y, z).applyMatrix4(shoe.matrixWorld);
          const surface = collision.sampleGround?.(corner.x, corner.z);
          const support =
            surface && Math.abs(surface.y - floor) <= stepHeight
              ? surface.y
              : floor;
          lift = Math.max(lift, support - corner.y);
        }
      }
    }
    return lift;
  };
}

export function createPlayer(scene, camera, canvas, collision) {
  const avatar = createCampusAvatar();
  scene.add(avatar);
  const animation = createPlayerAnimation(avatar);
  const footClearance = createFootClearance(avatar, collision);
  const position = new THREE.Vector3(19, 0.76, -23);
  avatar.position.copy(position);
  const velocity = new THREE.Vector3();
  const desired = new THREE.Vector3();
  const target = new THREE.Vector3();
  let active = false;
  let seat;
  let yaw = 0,
    pitch = -0.04,
    facing = Math.PI;
  let velocityY = 0,
    grounded = true,
    movementSpeed = 0,
    distance = 4.4;
  avatar.rotation.y = facing;
  function turn(amount) {
    yaw += amount;
    facing += amount;
  }
  const controls = createPlayerInput(canvas, {
    look(dx, dy) {
      turn(-dx * 0.003);
      pitch = THREE.MathUtils.clamp(pitch + dy * 0.0025, -0.6, 1.15);
    },
    zoom(delta) {
      distance = THREE.MathUtils.clamp(distance + delta * 0.007, 2.5, 12);
    },
    stop() {
      velocity.set(0, 0, 0);
    },
  });
  const { keys } = controls;
  function clearsBody(x, z, y) {
    return !collision.isBlocked(x, z, PLAYER_RADIUS, {
      bottom: y,
      top: y + PLAYER_HEIGHT,
    });
  }
  function stepTo(x, z) {
    const floor = collision.groundHeight(x, z);
    const y = Math.max(position.y, floor);
    if (floor - position.y > stepHeight || !clearsBody(x, z, y)) return false;
    position.set(x, y, z);
    return true;
  }
  function move(dx, dz) {
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.25));
    for (let i = 0; i < steps; i++) {
      if (dx && !stepTo(position.x + dx / steps, position.z)) velocity.x = 0;
      if (dz && !stepTo(position.x, position.z + dz / steps)) velocity.z = 0;
    }
    position.x = THREE.MathUtils.clamp(position.x, -283, 323);
    position.z = THREE.MathUtils.clamp(position.z, -183, 358);
  }
  function updateHeight(dt, jump, floor) {
    if (jump && grounded) {
      velocityY = 5.7;
      grounded = false;
    }
    const { x, y, z } = position;
    if (
      grounded &&
      y - floor <= stepHeight &&
      (y === floor || clearsBody(x, z, floor))
    ) {
      position.y = floor;
      return;
    }
    const next = Math.max(floor, y + (velocityY - 17 * dt) * dt);
    velocityY -= 17 * dt;
    if (clearsBody(x, z, next)) {
      position.y = next;
      grounded = next === floor;
      if (grounded) velocityY = 0;
      return;
    }
    // Find the last clear height on this step, both for landing and ceilings.
    let clear = y,
      blocked = next;
    for (let i = 0; i < 8; i++) {
      const middle = (clear + blocked) / 2;
      if (clearsBody(x, z, middle)) clear = middle;
      else blocked = middle;
    }
    position.y = clear;
    grounded = velocityY <= 0;
    velocityY = 0;
  }
  function teleport(p, angle = 0) {
    position.fromArray(p);
    position.y = collision.groundHeight(position.x, position.z);
    yaw = angle;
    facing = yaw + Math.PI;
    avatar.position.copy(position);
    avatar.rotation.y = facing;
    velocityY = 0;
    grounded = true;
    movementSpeed = 0;
    controls.clear();
    animation.reset();
  }
  return {
    position,
    avatar,
    get yaw() {
      return yaw;
    },
    getPose() {
      const { x, y, z } = seat ? position : avatar.position;
      return {
        x,
        y,
        z,
        facing: avatar.rotation.y,
        speed: movementSpeed,
        grounded,
        velocityY,
        shirt: avatar.userData.shirt,
      };
    },
    setActive(value) {
      active = value;
      controls.setActive(value);
    },
    captureMouse: controls.capture,
    setShirt(color) {
      setCharacterShirt(avatar, color);
    },
    input: controls.input,
    teleport,
    sit(p, angle) {
      if (seat) return;
      const arrival = position.toArray();
      const arrivalYaw = yaw;
      teleport(p, angle);
      const restorePose = poseSeated(avatar);
      seat = { arrival, arrivalYaw, restorePose };
    },
    stand() {
      if (!seat) return;
      seat.restorePose();
      teleport(seat.arrival, seat.arrivalYaw);
      seat = undefined;
    },
    update(dt, time) {
      if (seat) return;
      const oldX = position.x,
        oldZ = position.z;
      if (active) {
        if (keys.has("ArrowLeft")) turn(dt * 1.8);
        if (keys.has("ArrowRight")) turn(-dt * 1.8);
        const fb =
          Number(keys.has("KeyW") || keys.has("ArrowUp")) -
          Number(keys.has("KeyS") || keys.has("ArrowDown"));
        const lr = Number(keys.has("KeyD")) - Number(keys.has("KeyA"));
        desired
          .set(
            -Math.sin(yaw) * fb + Math.cos(yaw) * lr,
            0,
            -Math.cos(yaw) * fb - Math.sin(yaw) * lr,
          )
          .normalize();
        const speed = keys.has("ShiftLeft") || keys.has("ShiftRight") ? 7 : 3.6;
        desired.multiplyScalar(speed);
        const rate = desired.lengthSq() ? 16 : 22;
        const decay = Math.exp(-rate * dt);
        const dx =
          desired.x * dt + ((velocity.x - desired.x) * (1 - decay)) / rate;
        const dz =
          desired.z * dt + ((velocity.z - desired.z) * (1 - decay)) / rate;
        velocity.lerp(desired, 1 - decay);
        move(dx, dz);
        updateHeight(
          dt,
          controls.consumeJump(),
          collision.groundHeight(position.x, position.z),
        );
      }
      const traveled = Math.hypot(position.x - oldX, position.z - oldZ);
      movementSpeed = traveled / Math.max(dt, 0.001);
      if (traveled > 0.00001)
        facing = Math.atan2(position.x - oldX, position.z - oldZ);
      const angle = Math.atan2(
        Math.sin(facing - avatar.rotation.y),
        Math.cos(facing - avatar.rotation.y),
      );
      avatar.rotation.y += angle * (1 - Math.exp(-14 * dt));
      avatar.position.copy(position);
      animation.update(dt, time, {
        speed: movementSpeed,
        traveled,
        grounded,
        velocityY,
      });
      const floor = collision.groundHeight(position.x, position.z);
      if (position.y <= floor + stepHeight)
        avatar.position.y += footClearance(floor);
      target.copy(position);
      target.y += 1.5;
      let d = distance;
      const cameraX = Math.sin(yaw) * Math.cos(pitch);
      const cameraZ = Math.cos(yaw) * Math.cos(pitch);
      const cameraY = Math.sin(pitch);
      for (let t = 0.3; t <= distance; t += 0.2) {
        const y = Math.max(position.y + 0.45, target.y + 0.6 + cameraY * t);
        if (
          collision.isBlocked(
            position.x + cameraX * t,
            position.z + cameraZ * t,
            0.12,
            { camera: true, bottom: y - 0.12, top: y + 0.12 },
          )
        ) {
          d = Math.max(0.2, t - 0.2);
          break;
        }
      }
      camera.position.set(
        target.x + cameraX * d,
        target.y + 0.6 + cameraY * d,
        target.z + cameraZ * d,
      );
      camera.position.y = Math.max(position.y + 0.45, camera.position.y);
      target.x -= Math.sin(yaw) * 1.8;
      target.z -= Math.cos(yaw) * 1.8;
      target.y += 0.15;
      camera.lookAt(target);
    },
  };
}
