import * as THREE from "three";

const blend = (value, target, rate, dt) =>
  THREE.MathUtils.lerp(value, target, 1 - Math.exp(-rate * dt));

/** Animate the shared player joints without changing the collision body. */
export function createPlayerAnimation(avatar) {
  const { leftLeg, rightLeg, leftArm, rightArm } = avatar.userData;
  const upperBody = new THREE.Group();
  upperBody.position.y = 0.77;
  for (const part of [...avatar.children]) {
    if (part === leftLeg || part === rightLeg) continue;
    part.position.y -= upperBody.position.y;
    upperBody.add(part);
  }
  avatar.add(upperBody);
  let phase = 0,
    movement = 0,
    running = 0,
    airborne = 0,
    landing = 0;
  let pedal = 0;
  let wasGrounded = true;
  function reset() {
    phase = movement = running = airborne = landing = 0;
    pedal = 0;
    wasGrounded = true;
  }
  return {
    reset,
    update(
      dt,
      time,
      {
        speed,
        traveled,
        grounded,
        velocityY,
        flying,
        mode,
        wallSide = 0,
        charge = 0,
      },
    ) {
      if (mode === "bike" || mode === "swim") {
        const riding = mode === "bike";
        pedal += traveled * (riding ? 5.2 : 3.6);
        const stroke = Math.sin(pedal);
        const idle = Math.sin(time * 2.8) * 0.045;
        const leg = riding ? -0.55 : -0.18;
        const arm = riding ? -0.91 : -0.9;
        const armSwing = riding ? 0.02 : 0.74;
        const legSwing = (riding ? 0.33 : 0.22) * Math.min(1, speed / 2);
        leftLeg.rotation.x = blend(
          leftLeg.rotation.x,
          leg + stroke * legSwing,
          15,
          dt,
        );
        rightLeg.rotation.x = blend(
          rightLeg.rotation.x,
          leg - stroke * legSwing,
          15,
          dt,
        );
        leftArm.rotation.x = blend(
          leftArm.rotation.x,
          arm + stroke * armSwing,
          15,
          dt,
        );
        rightArm.rotation.x = blend(
          rightArm.rotation.x,
          arm - stroke * armSwing,
          15,
          dt,
        );
        leftArm.rotation.z = blend(
          leftArm.rotation.z,
          riding ? 0.08 : 0.72,
          12,
          dt,
        );
        rightArm.rotation.z = blend(
          rightArm.rotation.z,
          riding ? -0.08 : -0.72,
          12,
          dt,
        );
        upperBody.position.y = 0.77 + idle * (riding ? 0.15 : 0.58);
        upperBody.rotation.x = blend(
          upperBody.rotation.x,
          riding ? 0.35 : 0.28,
          12,
          dt,
        );
        upperBody.rotation.z = blend(
          upperBody.rotation.z,
          riding ? 0 : stroke * 0.17,
          12,
          dt,
        );
        return;
      }
      if (wasGrounded === false && grounded) landing = 1;
      wasGrounded = grounded;
      landing = blend(landing, 0, 13, dt);
      movement = blend(movement, Math.min(1, speed / 3.6), 12, dt);
      running = blend(
        running,
        THREE.MathUtils.clamp((speed - 3.6) / 3.4, 0, 1),
        8,
        dt,
      );
      airborne = blend(airborne, !grounded && !flying ? 1 : 0, 16, dt);
      if (grounded && !flying) phase += traveled * (3.9 - running * 0.85);
      const weight = movement * (1 - airborne);
      const idle = (1 - movement) * (1 - airborne);
      const stride = Math.sin(phase) * (0.53 + running * 0.27) * weight;
      const breath = Math.sin(time * 2.1);
      const sway = Math.sin(time * 1.15);
      const jumpTuck = THREE.MathUtils.clamp(velocityY / 5.7, -1, 1);
      const reaching = mode === "swing" || mode === "ledge";
      const spreading = mode === "glide";
      const poses = [
        [leftLeg, stride + airborne * (-0.22 - jumpTuck * 0.15)],
        [rightLeg, -stride + airborne * (0.2 - jumpTuck * 0.2)],
        [
          leftArm,
          -stride * (0.75 + running * 0.2) -
            airborne * (reaching ? 2.16 : 0.55) +
            idle * breath * 0.035,
        ],
        [
          rightArm,
          stride * (0.75 + running * 0.2) -
            airborne * (reaching ? 2.06 : 0.5) -
            idle * breath * 0.035,
        ],
      ];
      for (const [part, angle] of poses)
        part.rotation.x = blend(part.rotation.x, angle, 20, dt);
      leftArm.rotation.z = blend(
        leftArm.rotation.z,
        0.045 + idle * sway * 0.025 + airborne * (spreading ? 1.19 : 0.15),
        10,
        dt,
      );
      rightArm.rotation.z = blend(
        rightArm.rotation.z,
        -0.045 + idle * sway * 0.025 - airborne * (spreading ? 1.19 : 0.15),
        10,
        dt,
      );
      upperBody.position.y =
        0.77 +
        idle * breath * 0.012 +
        Math.abs(Math.sin(phase)) * weight * (0.023 + running * 0.025) -
        landing * 0.07 -
        charge * 0.12;
      upperBody.rotation.x = blend(
        upperBody.rotation.x,
        running * weight * 0.09 +
          airborne * 0.04 +
          landing * 0.09 +
          charge * 0.23,
        12,
        dt,
      );
      upperBody.rotation.z =
        idle * sway * 0.018 + Math.sin(phase) * weight * 0.018 - wallSide * 0.2;
    },
  };
}
