import * as THREE from "three";
import { createCharacter } from "./characters.js";
import { poseParkWalker } from "./park-crowd-poses.js";
import { createPlayerShadow } from "./player-shadow.js";

const outfits = [
  { shirt: "#c87146", skin: "#876047", outfit: "puffer", hairStyle: "curls" },
  {
    shirt: "#3e817f",
    skin: "#e7baa0",
    outfit: "jacket",
    hairStyle: "bob",
    backpack: true,
  },
  {
    shirt: "#9965a1",
    skin: "#b78165",
    outfit: "hoodie",
    hairStyle: "swept",
    glasses: true,
  },
];
const paving = /paving|mapped_(walk|road|crossing|curb)|fountain stone apron/i;
const random = (min, max) => THREE.MathUtils.randFloat(min, max);

function sampleRoute(collision, start, end, radius, spacing, pavedOnly) {
  const steps = Math.ceil(
    Math.hypot(end.x - start.x, end.z - start.z) / spacing,
  );
  const path = [];
  for (let index = 0; index <= steps; index++) {
    const x = THREE.MathUtils.lerp(start.x, end.x, index / steps);
    const z = THREE.MathUtils.lerp(start.z, end.z, index / steps);
    const ground = collision.sampleGround(x, z);
    if (!ground || (pavedOnly && !paving.test(ground.name))) return null;
    const y = Math.max(0.02, ground.y);
    if (
      (index > 0 && Math.abs(y - path[index - 1].y) > 0.26) ||
      collision.isBlocked(x, z, radius, { bottom: y, top: y + 2.05 })
    )
      return null;
    path.push(new THREE.Vector3(x, y, z));
  }
  return path;
}

function crossingAhead(collision, position, heading) {
  const forward = new THREE.Vector3(Math.sin(heading), 0, Math.cos(heading));
  const side = new THREE.Vector3(forward.z, 0, -forward.x);
  // Try each meter of the window from a random starting distance.
  const firstDistance = random(0, 8);
  for (let attempt = 0; attempt < 8; attempt++) {
    const distance = 12 + ((firstDistance + attempt) % 8);
    const center = position.clone().addScaledVector(forward, distance);
    const width = random(1.7, 3.2) * (Math.random() < 0.5 ? -1 : 1);
    const offset = side
      .clone()
      .multiplyScalar(width)
      .addScaledVector(forward, random(-0.85, 0.85));
    const start = center.clone().add(offset);
    const end = center.clone().sub(offset);
    const path = sampleRoute(collision, start, end, 0.5, 0.24, true);
    // Check the rider's approach so walkers do not appear behind a building or fence.
    if (path && sampleRoute(collision, position, center, 0.5, 0.85, false))
      return { path, length: start.distanceTo(end) };
  }
  return null;
}

export function createBikePedestrians(collision) {
  const root = new THREE.Group();
  root.name = "Pedestrians crossing ahead of bicycles";
  const walkers = outfits.map((outfit, index) => {
    const person = createCharacter(outfit);
    person.name = `Crossing pedestrian ${index + 1}`;
    person.visible = false;
    const shadow = createPlayerShadow(collision);
    shadow.root.scale.set(0.62, 0.65, 1);
    root.add(person, shadow.root);
    return { person, shadow, route: null, traveled: 0, speed: 0, phase: index };
  });
  let lastWalker;
  let untilNext = random(0.35, 0.6);

  function positionWalker(walker) {
    const { person, route, traveled, phase, shadow } = walker;
    const { path, length } = route;
    const progress = (traveled / length) * (path.length - 1);
    const index = Math.floor(progress);
    person.position.lerpVectors(path[index], path[index + 1], progress - index);
    poseParkWalker(person, traveled, phase);
    shadow.update({ position: person.position, avatar: person }, true);
  }

  return {
    root,
    update(dt, player) {
      for (const walker of walkers) {
        if (!walker.route) continue;
        walker.traveled += walker.speed * dt;
        if (walker.traveled >= walker.route.length) {
          walker.route = null;
          walker.person.visible = walker.shadow.root.visible = false;
        } else positionWalker(walker);
      }

      if (player.mode !== "bike" || player.bikeForwardSpeed < 2) return;
      untilNext -= dt;
      if (untilNext > 0) return;
      const available = walkers.filter(
        (walker) => !walker.route && walker !== lastWalker,
      );
      if (!available.length) return;
      const route = crossingAhead(
        collision,
        player.position,
        player.avatar.rotation.y,
      );
      if (!route) {
        untilNext = 0.12;
        return;
      }

      const walker = available[Math.floor(Math.random() * available.length)];
      walker.route = route;
      walker.traveled = 0;
      walker.speed = random(1.35, 1.85);
      const { path } = route;
      walker.person.rotation.y = Math.atan2(
        path.at(-1).x - path[0].x,
        path.at(-1).z - path[0].z,
      );
      walker.person.visible = true;
      positionWalker(walker);
      lastWalker = walker;
      untilNext = random(2.5, 4.5);
    },
  };
}
