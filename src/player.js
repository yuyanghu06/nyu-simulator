import * as THREE from "three";
import { createCharacter, setCharacterShirt } from "./characters.js";

export function createPlayer(scene, camera, canvas, collision) {
  const avatar = createCharacter({ shirt: "#7a43d1" });
  scene.add(avatar);
  const position = new THREE.Vector3(19, 0.76, -23);
  const keys = new Set();
  let active = false,
    yaw = 0,
    pitch = -0.04;
  let velocityY = 0,
    grounded = true,
    distance = 5.6,
    dragging = false;
  const forward = new THREE.Vector3(),
    right = new THREE.Vector3();
  const desired = new THREE.Vector3(),
    target = new THREE.Vector3();
  const look = (dx, dy) => {
    yaw -= dx * 0.004;
    pitch = THREE.MathUtils.clamp(pitch + dy * 0.003, -0.6, 1.15);
  };
  canvas.addEventListener("pointerdown", (e) => {
    if (!active) return;
    dragging = true;
    canvas.setPointerCapture(e.pointerId);
    canvas.focus({ preventScroll: true });
  });
  canvas.addEventListener("pointermove", (e) => {
    if (dragging && active) look(e.movementX, e.movementY);
  });
  canvas.addEventListener("pointerup", () => {
    dragging = false;
  });
  canvas.addEventListener("pointercancel", () => {
    dragging = false;
  });
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  canvas.addEventListener(
    "wheel",
    (e) => {
      if (active) {
        e.preventDefault();
        distance = THREE.MathUtils.clamp(distance + e.deltaY * 0.007, 2.5, 12);
      }
    },
    { passive: false },
  );
  window.addEventListener("keydown", (e) => {
    if (!active || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
    if (
      ["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(
        e.code,
      )
    )
      e.preventDefault();
    keys.add(e.code);
  });
  window.addEventListener("keyup", (e) => keys.delete(e.code));
  window.addEventListener("blur", () => {
    keys.clear();
    dragging = false;
  });
  function move(dx, dz) {
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.25));
    for (let i = 0; i < steps; i++) {
      if (!collision.isBlocked(position.x + dx / steps, position.z, 0.42))
        position.x += dx / steps;
      if (!collision.isBlocked(position.x, position.z + dz / steps, 0.42))
        position.z += dz / steps;
    }
    position.x = THREE.MathUtils.clamp(position.x, -283, 323);
    position.z = THREE.MathUtils.clamp(position.z, -183, 358);
  }
  function teleport(p, angle = 0) {
    position.fromArray(p);
    position.y = collision.groundHeight(position.x, position.z);
    yaw = angle;
    velocityY = 0;
    grounded = true;
    keys.clear();
  }
  return {
    position,
    avatar,
    get yaw() {
      return yaw;
    },
    setActive(value) {
      active = value;
      keys.clear();
      dragging = false;
    },
    setShirt(color) {
      setCharacterShirt(avatar, color);
    },
    input(code, down) {
      if (active && down) keys.add(code);
      else keys.delete(code);
    },
    teleport,
    update(dt, time) {
      let moving = false;
      if (active) {
        if (keys.has("ArrowLeft")) yaw += dt * 1.8;
        if (keys.has("ArrowRight")) yaw -= dt * 1.8;
        forward.set(-Math.sin(yaw), 0, -Math.cos(yaw));
        right.set(Math.cos(yaw), 0, -Math.sin(yaw));
        const fb =
          Number(keys.has("KeyW") || keys.has("ArrowUp")) -
          Number(keys.has("KeyS") || keys.has("ArrowDown"));
        const lr = Number(keys.has("KeyD")) - Number(keys.has("KeyA"));
        desired.copy(forward).multiplyScalar(fb).addScaledVector(right, lr);
        moving = desired.lengthSq() > 0;
        desired.normalize();
        const speed = keys.has("ShiftLeft") || keys.has("ShiftRight") ? 7 : 3.6;
        move(desired.x * speed * dt, desired.z * speed * dt);
        const floor = collision.groundHeight(position.x, position.z);
        if (keys.has("Space") && grounded) {
          velocityY = 5.7;
          grounded = false;
        }
        if (!grounded) {
          velocityY -= 17 * dt;
          position.y += velocityY * dt;
        }
        if (position.y <= floor || grounded) {
          position.y = floor;
          velocityY = 0;
          grounded = true;
        }
      }
      avatar.position.copy(position);
      if (moving) avatar.rotation.y = Math.atan2(desired.x, desired.z);
      else avatar.rotation.y = yaw + Math.PI;
      const stride = moving ? Math.sin(time * 11) * 0.6 : 0;
      for (const [part, sign] of [
        ["leftLeg", 1],
        ["rightLeg", -1],
        ["leftArm", -1],
        ["rightArm", 1],
      ]) {
        if (avatar.userData[part])
          avatar.userData[part].rotation.x = stride * sign;
      }
      target.copy(position).add(new THREE.Vector3(0, 1.5, 0));
      let d = distance;
      for (let t = 0.6; t < distance; t += 0.5) {
        if (
          collision.isBlocked(
            position.x + Math.sin(yaw) * t,
            position.z + Math.cos(yaw) * t,
            0.12,
          )
        ) {
          d = Math.max(0.7, t - 0.5);
          break;
        }
      }
      camera.position.set(
        target.x + Math.sin(yaw) * d * Math.cos(pitch),
        target.y + 1.2 + Math.sin(pitch) * d,
        target.z + Math.cos(yaw) * d * Math.cos(pitch),
      );
      camera.position.y = Math.max(position.y + 0.45, camera.position.y);
      target.x -= Math.sin(yaw) * 2.4;
      target.z -= Math.cos(yaw) * 2.4;
      camera.lookAt(target);
    },
  };
}
