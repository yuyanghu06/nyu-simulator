import * as THREE from "three";

const presets = [
  ["follow", 4.4, 0, 58],
  ["close", 2.7, 0.04, 52],
  ["wide", 7.7, 0.11, 64],
  ["overhead", 10.4, 0.81, 55],
];

export function createPlayerCamera(
  camera,
  collision,
  allowsSteepView = () => false,
) {
  const target = new THREE.Vector3();
  const offset = new THREE.Vector3();
  let preset = 0;
  let firstPerson = false;
  let shoulder = 0;
  let zoomOffset = 0;
  let pitch = -0.04;
  return {
    get view() {
      return firstPerson ? "firstPerson" : presets[preset][0];
    },
    get shouldShowAvatar() {
      return !firstPerson;
    },
    look(dy, position) {
      const minPitch = allowsSteepView(position) ? -1.4 : -0.6;
      pitch = THREE.MathUtils.clamp(pitch + dy, minPitch, 1.15);
    },
    zoom(delta) {
      zoomOffset = THREE.MathUtils.clamp(zoomOffset + delta * 0.007, -4, 7.6);
    },
    select(view) {
      const next = presets.findIndex(([name]) => name === view);
      if (next === -1 && view !== "firstPerson") return;
      firstPerson = view === "firstPerson";
      if (next !== -1) preset = next;
      zoomOffset = 0;
    },
    cycle() {
      if (firstPerson) {
        firstPerson = false;
        preset = 0;
      } else if (preset === presets.length - 1) firstPerson = true;
      else preset++;
      zoomOffset = 0;
    },
    toggleFirstPerson() {
      firstPerson = !firstPerson;
    },
    swapShoulder() {
      shoulder = shoulder < 0 ? 0.7 : -0.7;
    },
    update(position, yaw, mode, ignorePolygon) {
      const steepView = allowsSteepView(position);
      if (!steepView) pitch = Math.max(-0.6, pitch);
      const [, baseDistance, elevation, fov] = presets[preset];
      const newFov = firstPerson ? 68 : fov;
      if (camera.fov !== newFov) {
        camera.fov = newFov;
        camera.updateProjectionMatrix();
      }
      const rise = mode === "bike" ? 0.27 : mode === "swim" ? -0.29 : 0;
      const sin = Math.sin(yaw);
      const cos = Math.cos(yaw);
      if (firstPerson) {
        camera.position.set(position.x, position.y + 1.65 + rise, position.z);
        const horizontal = Math.cos(pitch);
        target.set(
          camera.position.x - sin * horizontal,
          camera.position.y - Math.sin(pitch),
          camera.position.z - cos * horizontal,
        );
        camera.lookAt(target);
        return;
      }
      const orbitPitch = steepView ? Math.max(-0.34, pitch) : pitch;
      const angle = THREE.MathUtils.clamp(orbitPitch + elevation, -0.6, 1.32);
      const distance = THREE.MathUtils.clamp(
        baseDistance + zoomOffset,
        2.4,
        16,
      );
      offset.set(
        sin * Math.cos(angle) * distance + cos * shoulder,
        Math.sin(angle) * distance,
        cos * Math.cos(angle) * distance - sin * shoulder,
      );
      const baseY = position.y + 2.1 + rise;
      let fraction = 1;
      for (let t = 0.3; t <= distance; t += 0.2) {
        const factor = t / distance;
        const y = Math.max(position.y + 0.45, baseY + offset.y * factor);
        if (
          collision.isBlocked(
            position.x + offset.x * factor,
            position.z + offset.z * factor,
            0.12,
            { camera: true, bottom: y - 0.12, top: y + 0.12, ignorePolygon },
          )
        ) {
          fraction = Math.max(0.2, t - 0.2) / distance;
          break;
        }
      }
      camera.position.set(
        position.x + offset.x * fraction,
        Math.max(position.y + 0.45, baseY + offset.y * fraction),
        position.z + offset.z * fraction,
      );
      target.set(
        position.x - sin * 1.8 + cos * shoulder * 0.24,
        position.y + 1.65 + rise,
        position.z - cos * 1.8 - sin * shoulder * 0.24,
      );
      camera.lookAt(target);
      // Aim past the player toward the ceiling with the camera above the floor.
      if (steepView && pitch < orbitPitch) camera.rotateX(orbitPitch - pitch);
    },
  };
}
