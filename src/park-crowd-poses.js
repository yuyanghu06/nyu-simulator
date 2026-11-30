import * as THREE from "three";

// A gesture rises and settles over part of a repeating cycle.
function gesture(time, duration, release) {
  const phase = (time % duration) / duration;
  return (
    THREE.MathUtils.smoothstep(phase, 0.05, 0.18) *
    (1 - THREE.MathUtils.smoothstep(phase, release, release + 0.14))
  );
}

export function poseParkWalker(person, traveled, offset) {
  const { leftLeg, rightLeg, leftArm, rightArm, torso, face } = person.userData;
  const step = traveled * (4.15 + offset * 0.12) + offset * 1.9;
  const stride = Math.sin(step);
  leftLeg.rotation.x = stride * 0.5;
  rightLeg.rotation.x = -stride * 0.5;
  leftArm.rotation.x = -stride * 0.38 - 0.04;
  rightArm.rotation.x = stride * 0.38 + 0.02;
  leftArm.rotation.z = -0.06;
  rightArm.rotation.z = 0.06;
  torso.rotation.z = stride * 0.034;
  face.rotation.y = Math.sin(traveled * 0.82 + offset) * 0.2;
  person.position.y += 0.026 * Math.abs(stride);
}

export function poseParkVisitor(person, time, offset) {
  const { activity, leftArm, rightArm, torso, face, leftLeg, rightLeg } =
    person.userData;
  const t = time + offset;
  const sway = Math.sin(t * 1.35);
  leftArm.rotation.set(sway * 0.055, 0, -0.066);
  rightArm.rotation.set(-sway * 0.055, 0, 0.066);
  leftLeg.rotation.z = -0.032;
  rightLeg.rotation.z = 0.032;
  torso.rotation.z = sway * 0.04;
  face.rotation.set(sway * 0.047, Math.sin(t * 0.79) * 0.24, sway * 0.028);

  if (activity === "chat") {
    const speaking = gesture(t, 5.9, 0.48);
    rightArm.rotation.x += speaking * (-0.94 + 0.17 * Math.sin(t * 7.3));
    rightArm.rotation.z -= speaking * 0.32;
    face.rotation.x += speaking * Math.sin(t * 4.1) * 0.13;
  }
  if (activity === "clap") {
    const cheering = gesture(t, 4.8, 0.64);
    const close = 0.41 + Math.sin(t * 19) * 0.22;
    leftArm.rotation.x -= cheering * 1.1;
    rightArm.rotation.x -= cheering * 1.1;
    leftArm.rotation.z += cheering * close;
    rightArm.rotation.z -= cheering * close;
    face.rotation.x -= cheering * 0.1;
  }
  if (activity === "photo" || activity === "phone") {
    const photo = activity === "photo";
    const lift = gesture(t, photo ? 7.5 : 6.2, 0.65);
    rightArm.rotation.x -= lift * (photo ? 1.92 : 1.24);
    rightArm.rotation.z -= lift * 0.47;
    leftArm.rotation.x -= lift * (photo ? 1.85 : 0.98);
    leftArm.rotation.z += lift * 0.4;
    face.rotation.x += lift * (photo ? -0.05 : 0.33);
    face.rotation.y *= 1 - lift;
  }
  if (activity === "watch") {
    const nod = gesture(t, 5.4, 0.34);
    face.rotation.x += nod * 0.19 * Math.sin(t * 6.5);
  }
}

export function animateStreetCharacter(person, time, index) {
  const { activity, leftArm, rightArm, torso, face, hoop } = person.userData;
  const t = time + index * 0.53;
  const sway = Math.sin(t * 1.7);
  torso.rotation.z = sway * 0.018;
  face.rotation.y = Math.sin(t * 1.03) * 0.13;

  if (activity === "guitar") {
    const stroke = Math.sin(t * 12.1);
    leftArm.rotation.set(-0.83 + stroke * 0.19, 0, 0.34 - stroke * 0.14);
    rightArm.rotation.x = -1.51 + 0.048 * Math.sin(t * 2);
    face.rotation.x = 0.12 + Math.sin(t * 3.1) * 0.11;
  }
  if (activity === "hoop") {
    const beat = t * 4.2;
    leftArm.rotation.set(0.07 + Math.sin(beat) * 0.29, 0, -0.83 + sway * 0.29);
    rightArm.rotation.set(-0.28 - Math.sin(beat) * 0.29, 0, 0.83 + sway * 0.29);
    torso.rotation.z = 0.07 * Math.sin(beat);
    person.rotation.y = -0.5 + Math.sin(t * 1.25) * 0.49;
    hoop.position.set(
      Math.cos(beat) * 0.09,
      0.94 + sway * 0.055,
      Math.sin(beat) * 0.09,
    );
    hoop.rotation.set(
      Math.PI / 2 + Math.sin(beat) * 0.16,
      Math.cos(beat) * 0.18,
      beat,
    );
  }
  if (activity === "chess") {
    const reach = gesture(time + index * 2.8, 5.6, 0.46);
    rightArm.rotation.x = -0.6 - reach * 0.66;
    rightArm.rotation.z = -reach * 0.25;
    face.rotation.x = 0.15 + reach * 0.23;
    face.rotation.y -= reach * 0.14;
  }
}
