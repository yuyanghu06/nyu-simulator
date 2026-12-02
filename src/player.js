import * as THREE from "three";
import {
  createCampusAvatar,
  poseSeated,
  setCharacterShirt,
} from "./characters.js";
import { createPlayerInput } from "./player-input.js";
import { createPlayerAnimation } from "./player-animation.js";
import { createPlayerCamera } from "./player-camera.js";
import { createCampusAbilities } from "./campus-abilities.js";
import {
  bikeClear,
  createCampusBike,
  CITI_BIKE_COLOR,
  DEFAULT_BIKE_COLOR,
} from "./campus-bike.js";
import { createFountainSwimming } from "./player-water.js";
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

export function createPlayer(scene, camera, canvas, collision, options = {}) {
  const {
    settings = {},
    fountainCenter,
    fountainBasin,
    allowsSteepView,
  } = options;
  const avatar = createCampusAvatar();
  scene.add(avatar);
  const animation = createPlayerAnimation(avatar);
  const footClearance = createFootClearance(avatar, collision);
  const view = createPlayerCamera(camera, collision, allowsSteepView);
  view.select(settings.view);
  const abilities = createCampusAbilities(
    scene,
    collision,
    () => settings.abilities,
  );
  const water = createFountainSwimming(fountainCenter, fountainBasin);
  const position = new THREE.Vector3(19, 0.76, -23);
  const velocity = new THREE.Vector3();
  const desired = new THREE.Vector3();
  avatar.position.copy(position);
  let active = false;
  let seat;
  let yaw = 0;
  let facing = Math.PI;
  let velocityY = 0;
  let grounded = true;
  let movementSpeed = 0;
  let bike;
  let riding = false;
  let rideSpeed = 0;
  let rideRoll = 0;
  let mode = "walk";
  avatar.rotation.y = facing;

  function turn(amount) {
    yaw += amount;
    if (!riding) facing += amount;
  }

  function stop() {
    velocity.set(0, 0, 0);
    rideSpeed = 0;
    abilities.reset();
  }

  const controls = createPlayerInput(canvas, {
    look(dx, dy) {
      const sensitivity = settings.sensitivity ?? 1;
      turn(-dx * 0.003 * sensitivity);
      view.look(dy * 0.0025 * sensitivity, position);
    },
    zoom: view.zoom,
    stop,
    bindings: () => settings.bindings,
  });

  const floorAt = (x, z) => water.surface(x, z) ?? collision.groundHeight(x, z);
  function clearsBody(x, z, y) {
    const ignorePolygon = riding ? undefined : water.ignorePolygon;
    return (
      !water.hitsNozzle(x, z, y) &&
      !collision.isBlocked(x, z, PLAYER_RADIUS, {
        bottom: y,
        top: y + PLAYER_HEIGHT,
        ignorePolygon,
      })
    );
  }

  function stepTo(x, z) {
    const floor = floorAt(x, z);
    const y = Math.max(position.y, floor);
    const step = water.ignorePolygon ? 0.39 : stepHeight;
    if (floor - position.y > step || !clearsBody(x, z, y)) return false;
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

  function updateHeight(dt, jump, floor, effect = {}) {
    if (effect.lift || (jump && grounded)) {
      velocityY = effect.lift || (mode === "swim" ? 7.7 : 5.7);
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
    velocityY += (effect.verticalDelta ?? 0) - (effect.gravity ?? 17) * dt;
    if (effect.maxFall) velocityY = Math.max(-effect.maxFall, velocityY);
    const next = Math.max(floor, y + velocityY * dt);
    if (clearsBody(x, z, next)) {
      position.y = next;
      grounded = next === floor;
      if (grounded) velocityY = 0;
      return;
    }
    // Find the last clear height on this step, both for landing and ceilings.
    let clear = y;
    let blocked = next;
    for (let i = 0; i < 8; i++) {
      const middle = (clear + blocked) / 2;
      if (clearsBody(x, z, middle)) clear = middle;
      else blocked = middle;
    }
    position.y = clear;
    grounded = velocityY <= 0;
    velocityY = 0;
  }

  function canRideAt(x, z, heading, floor) {
    return (
      clearsBody(x, z, floor) && bikeClear(collision, x, z, heading, floor)
    );
  }

  function showBike(at, color) {
    if (!bike) {
      bike = createCampusBike();
      scene.add(bike.root);
    }
    bike.setFrameColor(color);
    bike.update(at, facing, 0);
    bike.root.visible = true;
  }

  function callBike() {
    if (riding || !grounded || water.ignorePolygon) return false;
    for (const offset of [0.78, -0.78, 1.57, -1.57, 0, Math.PI]) {
      const angle = facing + offset;
      const x = position.x + Math.sin(angle) * 1.9;
      const z = position.z + Math.cos(angle) * 1.9;
      const floor = collision.groundHeight(x, z);
      if (Math.abs(floor - position.y) > 0.7 || !canRideAt(x, z, facing, floor))
        continue;
      showBike(new THREE.Vector3(x, floor, z), DEFAULT_BIKE_COLOR);
      return true;
    }
    return false;
  }

  function toggleRide(rental = false) {
    if (riding) {
      riding = false;
      mode = "walk";
      rideSpeed = rideRoll = 0;
      bike.update(position, facing, 0);
      animation.reset();
      return true;
    }
    if (rental ? !grounded || water.ignorePolygon : !bikeNearby()) return false;
    if (!canRideAt(position.x, position.z, facing, position.y)) return false;
    if (rental) showBike(position, CITI_BIKE_COLOR);
    else bike.update(position, facing, 0);
    riding = true;
    mode = "bike";
    stop();
    return true;
  }

  function bikeNearby() {
    return Boolean(
      grounded &&
      !water.ignorePolygon &&
      bike?.root.visible &&
      position.distanceToSquared(bike.root.position) <= 2.65 ** 2,
    );
  }

  function advanceBike(dt, forward, right, sprint) {
    rideSpeed = THREE.MathUtils.damp(
      rideSpeed,
      forward >= 0 ? forward * (sprint ? 13.2 : 10.8) : forward * 2.5,
      forward ? 3.7 : 4.7,
      dt,
    );
    const turnAmount = -right * dt * (rideSpeed < -0.4 ? -1 : 1) * 1.75;
    const nextFacing = facing + turnAmount;
    if (canRideAt(position.x, position.z, nextFacing, position.y)) {
      facing = nextFacing;
      yaw += turnAmount;
    }
    rideRoll = THREE.MathUtils.damp(
      rideRoll,
      right * Math.min(Math.abs(rideSpeed) * 0.021, 0.22),
      7,
      dt,
    );
    const distance = rideSpeed * dt;
    const steps = Math.max(1, Math.ceil(Math.abs(distance) / 0.2));
    const dx = Math.sin(facing) * (distance / steps);
    const dz = Math.cos(facing) * (distance / steps);
    let traveled = 0;
    for (let i = 0; i < steps; i++) {
      const x = position.x + dx;
      const z = position.z + dz;
      const floor = collision.groundHeight(x, z);
      if (
        Math.abs(floor - position.y) > stepHeight ||
        !canRideAt(x, z, facing, floor)
      ) {
        rideSpeed = 0;
        break;
      }
      position.set(x, floor, z);
      traveled += distance / steps;
    }
    bike.update(position, facing, traveled, rideRoll);
  }

  function advanceFoot(dt, forward, right, sprint) {
    water.update(position, grounded);
    const swimming = water.isSwimming(position);
    const jump = controls.consumeJump();
    desired.set(
      -Math.sin(yaw) * forward + Math.cos(yaw) * right,
      0,
      -Math.cos(yaw) * forward - Math.sin(yaw) * right,
    );
    const magnitude = Math.min(1, desired.length());
    desired.normalize();
    if (water.ignorePolygon) abilities.reset();
    const effect = water.ignorePolygon
      ? {}
      : abilities.advance({
          dt,
          position,
          velocity,
          velocityY,
          grounded,
          jump,
          sprint,
          desired,
          yaw,
          floorAt,
          clearsBody,
        });
    mode = swimming ? "swim" : abilities.mode;
    if (effect.held) {
      grounded = false;
      velocityY = 0;
      return;
    }
    if (effect.dynamic) move(velocity.x * dt, velocity.z * dt);
    else {
      const speed = swimming ? 2.62 : mode === "glide" ? 7.4 : sprint ? 7 : 3.6;
      desired.multiplyScalar(
        speed * (mode === "glide" ? Math.max(0.68, magnitude) : magnitude),
      );
      const rate = desired.lengthSq() ? 16 : 22;
      const decay = Math.exp(-rate * dt);
      const dx =
        desired.x * dt + ((velocity.x - desired.x) * (1 - decay)) / rate;
      const dz =
        desired.z * dt + ((velocity.z - desired.z) * (1 - decay)) / rate;
      velocity.lerp(desired, 1 - decay);
      move(dx, dz);
    }
    updateHeight(dt, jump, floorAt(position.x, position.z), effect);
    water.update(position, grounded);
    if (!water.isSwimming(position) && mode === "swim") mode = "walk";
  }

  function teleport(p, angle = 0) {
    if (riding) toggleRide();
    water.reset();
    position.fromArray(p);
    position.y = collision.groundHeight(position.x, position.z);
    yaw = angle;
    facing = yaw + Math.PI;
    avatar.position.copy(position);
    avatar.rotation.y = facing;
    velocityY = 0;
    grounded = true;
    movementSpeed = 0;
    mode = "walk";
    controls.clear();
    animation.reset();
  }

  function action(name, down = true) {
    if (!active) return false;
    switch (name) {
      case "bike":
        return down && callBike();
      case "ride":
        return down && toggleRide();
      case "rentBike":
        return down && !riding && toggleRide(true);
      case "view":
        if (down) view.cycle();
        return down;
      case "shoulder":
        if (down) view.swapShoulder();
        return down;
      case "firstPerson":
        if (down) view.toggleFirstPerson();
        return down;
      case "charge":
        if (abilities.mode === "ledge")
          return abilities.action("drop", down, grounded);
        break;
      default:
        break;
    }
    return (
      !riding &&
      !water.isSwimming(position) &&
      abilities.action(
        name,
        down,
        grounded,
        position.y - floorAt(position.x, position.z),
      )
    );
  }

  return {
    position,
    avatar,
    action,
    get yaw() {
      return yaw;
    },
    get mode() {
      return mode;
    },
    get bikeForwardSpeed() {
      return riding && rideSpeed > 0 ? movementSpeed : 0;
    },
    get view() {
      return view.view;
    },
    get charge() {
      return abilities.charge;
    },
    get bicyclePosition() {
      return bike?.root.visible ? bike.root.position : null;
    },
    get bikeNearby() {
      return bikeNearby();
    },
    setView: view.select,
    getPose() {
      return {
        x: position.x,
        y: mode === "walk" && !seat ? avatar.position.y : position.y,
        z: position.z,
        facing: avatar.rotation.y,
        speed: movementSpeed,
        grounded,
        velocityY,
        shirt: avatar.userData.shirt,
        mode,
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
    setAnalog: controls.setAnalog,
    teleport,
    sit(p, angle) {
      if (seat) return;
      const arrival = position.toArray();
      const arrivalYaw = yaw;
      teleport(p, angle);
      avatar.visible = true;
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
      const oldX = position.x;
      const oldZ = position.z;
      if (active) {
        if (controls.keys.has("ArrowLeft")) turn(dt * 1.8);
        if (controls.keys.has("ArrowRight")) turn(-dt * 1.8);
        const [forward, right] = controls.axes();
        const sprint =
          controls.keys.has("ShiftLeft") || controls.keys.has("ShiftRight");
        if (riding) {
          controls.consumeJump();
          advanceBike(dt, forward, right, sprint);
        } else advanceFoot(dt, forward, right, sprint);
      }
      const traveled = Math.hypot(position.x - oldX, position.z - oldZ);
      movementSpeed = traveled / Math.max(dt, 0.001);
      if (!riding && traveled > 0.00001)
        facing = Math.atan2(position.x - oldX, position.z - oldZ);
      const angle = Math.atan2(
        Math.sin(facing - avatar.rotation.y),
        Math.cos(facing - avatar.rotation.y),
      );
      if (riding) avatar.rotation.y = facing;
      else avatar.rotation.y += angle * (1 - Math.exp(-14 * dt));
      avatar.position.copy(position);
      animation.update(dt, time, {
        speed: movementSpeed,
        traveled,
        grounded,
        velocityY,
        mode,
        wallSide: abilities.wallSide,
        charge: abilities.charge,
      });
      const floor = floorAt(position.x, position.z);
      if (riding) {
        avatar.position.y += 0.25;
        avatar.position.x -= Math.sin(facing) * 0.2;
        avatar.position.z -= Math.cos(facing) * 0.2;
      } else if (mode !== "swim" && position.y <= floor + stepHeight)
        avatar.position.y += footClearance(floor);
      abilities.draw(position, facing);
      avatar.visible = view.shouldShowAvatar;
      view.update(position, yaw, mode, water.ignorePolygon);
    },
  };
}
