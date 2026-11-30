import * as THREE from "three";
import { createCharacter } from "./characters.js";
import { addCharacterPart, characterShape } from "./character-shapes.js";
import { createParkCrowdLayout } from "./park-crowd-layout.js";
import { poseParkVisitor, poseParkWalker } from "./park-crowd-poses.js";

const coats = [
  "#914b49",
  "#557760",
  "#dac094",
  "#5b6a9d",
  "#a26386",
  "#bf824d",
  "#367b81",
  "#b5ad94",
  "#7c628c",
  "#7e8151",
  "#586074",
  "#bc7f77",
];
const skinTones = [
  "#c79169",
  "#876047",
  "#d6a884",
  "#6c4938",
  "#e7baa0",
  "#aa7556",
];
const hairColors = ["#3c2a26", "#927352", "#312b30", "#242126", "#a9744c"];
const trousers = ["#373845", "#4c6178", "#665949", "#363b33", "#736575"];

function makeVisitor(activity, i) {
  const person = createCharacter({
    shirt: coats[i % coats.length],
    skin: skinTones[(i * 5 + Math.floor(i / 3)) % skinTones.length],
    hair: hairColors[i % hairColors.length],
    pants: trousers[(i * 3) % trousers.length],
    hat: i % 5 === 0 ? "beanie" : i % 7 === 0 ? "cap" : false,
    hairStyle: ["crop", "bob", "swept", "curls"][Math.floor(i / 2) % 4],
    outfit: ["jacket", "sweater", "hoodie", "puffer"][i % 4],
    glasses: i % 8 === 3,
    backpack: activity === "walk" && i % 3 === 0,
    crowd: true,
  });
  person.scale.setScalar(0.94 + ((i * 7) % 13) * 0.01);
  person.userData.activity = activity;
  if (activity === "photo" || activity === "phone") {
    const hand = person.userData.rightArm;
    addCharacterPart(
      hand,
      "round",
      [0.115, 0.035, 0.17],
      [0, -0.555, 0.033],
      "#252934",
      true,
    );
    addCharacterPart(
      hand,
      "round",
      [0.085, 0.008, 0.125],
      [0, -0.535, 0.036],
      "#8cacae",
      true,
    );
  }
  return person;
}

function walk(person, { route, speed, phase }, time, offset) {
  const traveled = phase * route.length + time * speed;
  const position =
    ((traveled % route.length) / route.length) * route.samples.length;
  const i = Math.floor(position);
  const fraction = position - i;
  const sample = (index) =>
    route.samples[(index + route.samples.length) % route.samples.length];
  const before = sample(i - 1);
  const current = sample(i);
  const next = sample(i + 1);
  const after = sample(i + 2);
  person.position.lerpVectors(current, next, fraction);
  const floor = person.position.y;
  const dx = THREE.MathUtils.lerp(
    next.x - before.x,
    after.x - current.x,
    fraction,
  );
  const dz = THREE.MathUtils.lerp(
    next.z - before.z,
    after.z - current.z,
    fraction,
  );
  person.rotation.y = Math.atan2(dx, dz);
  poseParkWalker(person, traveled, offset);
  return floor;
}

function createShadowTexture() {
  const size = 24;
  const pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const distance = Math.hypot((x + 0.5) / 12 - 1, (y + 0.5) / 12 - 1);
      pixels[(y * size + x) * 4 + 3] = 76 * Math.max(0, 1 - distance) ** 1.5;
    }
  }
  const texture = new THREE.DataTexture(pixels, size, size);
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export function createParkCrowd(collision) {
  const layout = createParkCrowdLayout(collision);
  const people = layout.map(({ activity }, i) => makeVisitor(activity, i));
  const root = new THREE.Group();
  root.name = "Washington Square Park visitors";

  // Draw the same shapes and colors as the main characters in shared batches.
  const forms = new Map();
  for (const person of people) {
    person.traverse((part) => {
      if (!part.isMesh) return;
      const { form, dimensions } = part.userData;
      if (!forms.has(form)) forms.set(form, []);
      forms.get(form).push({ part, scale: new THREE.Vector3(...dimensions) });
    });
  }
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.88,
  });
  const bounds = new THREE.Box3();
  for (const { route, floor } of layout) {
    if (route) for (const point of route.samples) bounds.expandByPoint(point);
    else bounds.expandByPoint(floor);
  }
  bounds.expandByScalar(2.2);
  const sphere = bounds.getBoundingSphere(new THREE.Sphere());
  const batches = Array.from(forms, ([form, items]) => {
    const mesh = new THREE.InstancedMesh(
      characterShape(form),
      material,
      items.length,
    );
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.boundingSphere = sphere;
    items.forEach(({ part }, i) => mesh.setColorAt(i, part.material.color));
    root.add(mesh);
    return { mesh, items };
  });

  // The sun shadows are cached. Simple contact shadows move with visitors.
  const shadows = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1.28, 1.05),
    new THREE.MeshBasicMaterial({
      map: createShadowTexture(),
      transparent: true,
      depthWrite: false,
    }),
    people.length,
  );
  shadows.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  shadows.boundingSphere = sphere;
  root.add(shadows);
  const matrix = new THREE.Matrix4();

  function update(time) {
    people.forEach((person, i) => {
      const plan = layout[i];
      const offset = (i * 0.713) % 5.8;
      let floor;
      if (plan.route) floor = walk(person, plan, time, offset);
      else {
        person.position.copy(plan.floor);
        person.rotation.y = plan.facing;
        poseParkVisitor(person, time, offset);
        floor = plan.floor.y;
      }
      person.updateMatrixWorld(true);
      const { x, z } = person.position;
      matrix.makeRotationX(-Math.PI / 2).setPosition(x, floor + 0.019, z);
      shadows.setMatrixAt(i, matrix);
    });
    shadows.instanceMatrix.needsUpdate = true;
    for (const { mesh, items } of batches) {
      items.forEach(({ part, scale }, i) => {
        mesh.setMatrixAt(i, matrix.copy(part.matrixWorld).scale(scale));
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  update(0);
  return { root, people, update };
}
