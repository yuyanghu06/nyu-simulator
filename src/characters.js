import * as THREE from "three";

const materials = new Map();
function material(color) {
  if (!materials.has(color)) {
    materials.set(
      color,
      new THREE.MeshStandardMaterial({ color, roughness: 0.88 }),
    );
  }
  return materials.get(color);
}

function box(parent, dimensions, position, color) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(...dimensions),
    material(color),
  );
  mesh.position.set(...position);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function limb(parent, x, y, length, width, color) {
  const joint = new THREE.Group();
  joint.position.set(x, y, 0);
  box(joint, [width, length, width], [0, -length / 2, 0], color);
  parent.add(joint);
  return joint;
}

/** Original low-poly characters. Feet are at local Y=0; height is 1.8 meters. */
export function createCharacter({
  shirt = "#7446cf",
  skin = "#c79169",
  hair = "#282329",
  pants = "#252c3c",
  suit = false,
  hat = false,
} = {}) {
  const root = new THREE.Group();
  const torso = box(root, [0.49, 0.6, 0.29], [0, 1.1, 0], shirt);
  box(root, [0.38, 0.12, 0.25], [0, 0.77, 0], pants);
  const leftLeg = limb(root, -0.13, 0.76, 0.62, 0.19, pants);
  const rightLeg = limb(root, 0.13, 0.76, 0.62, 0.19, pants);
  box(leftLeg, [0.21, 0.12, 0.34], [0, -0.69, 0.055], "#e8e3da");
  box(rightLeg, [0.21, 0.12, 0.34], [0, -0.69, 0.055], "#e8e3da");
  const leftArm = limb(root, -0.33, 1.35, 0.46, 0.16, shirt);
  const rightArm = limb(root, 0.33, 1.35, 0.46, 0.16, shirt);
  box(leftArm, [0.14, 0.17, 0.15], [0, -0.48, 0], skin);
  box(rightArm, [0.14, 0.17, 0.15], [0, -0.48, 0], skin);
  box(root, [0.14, 0.13, 0.14], [0, 1.43, 0], skin);
  const face = new THREE.Group();
  face.position.y = 1.62;
  root.add(face);
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.205, 10, 8),
    material(skin),
  );
  head.scale.set(0.87, 1, 0.85);
  head.castShadow = true;
  face.add(head);
  box(face, [0.33, 0.15, 0.29], [0, 0.14, -0.015], hair);
  box(face, [0.33, 0.16, 0.08], [0, 0.03, -0.14], hair);
  for (const x of [-0.065, 0.065]) {
    box(face, [0.024, 0.025, 0.013], [x, 0.02, 0.172], "#201e26");
  }
  if (suit) {
    box(root, [0.13, 0.37, 0.025], [0, 1.18, 0.16], "#f9f5ee");
    box(root, [0.045, 0.29, 0.035], [0, 1.17, 0.183], "#b16679");
    box(root, [0.11, 0.025, 0.025], [-0.13, 1.24, 0.16], "#dfd9cb");
    box(rightArm, [0.3, 0.24, 0.12], [0, -0.68, 0], "#5e4435");
    box(rightArm, [0.13, 0.06, 0.05], [0, -0.54, 0], "#9b8c78");
  }
  if (hat) {
    box(face, [0.42, 0.07, 0.43], [0, 0.19, 0.03], shirt);
    box(face, [0.31, 0.14, 0.29], [0, 0.27, -0.01], shirt);
  }
  root.userData = { leftLeg, rightLeg, leftArm, rightArm, torso, face, shirt };
  return root;
}

export function setCharacterShirt(character, color) {
  character.userData.torso.material = material(color);
  for (const name of ["leftArm", "rightArm"]) {
    character.userData[name].children[0].material = material(color);
  }
  character.userData.shirt = color;
}

export function poseSeated(character) {
  character.position.y -= 0.18;
  for (const name of ["leftLeg", "rightLeg"]) {
    const leg = character.userData[name];
    const [thigh, shoe] = leg.children;
    thigh.scale.y = 0.34 / 0.62;
    thigh.position.y = -0.17;
    leg.rotation.x = -1.4;
    const knee = new THREE.Group();
    knee.position.y = -0.34;
    knee.rotation.x = 1.4;
    box(
      knee,
      [0.18, 0.39, 0.18],
      [0, -0.195, 0],
      thigh.material.color.getStyle(),
    );
    shoe.position.set(0, -0.43, 0.055);
    knee.add(shoe);
    leg.add(knee);
  }
  character.userData.leftArm.rotation.x = -0.6;
  character.userData.rightArm.rotation.x = -0.6;
}
