import * as THREE from "three";
import {
  addCharacterPart,
  characterMaterial,
  combineCharacterParts,
  tinted,
} from "./character-shapes.js";
import { buildCharacterFace } from "./character-face.js";
import {
  defaultCampusAppearance,
  readCampusAppearance,
} from "./character-appearance.js";

export {
  campusAppearancePalettes,
  defaultCampusAppearance,
} from "./character-appearance.js";

const ink = "#2c2b35";
const canvas = "#dfdfd7";
const pack = "#343548";

function makeJoint(parent, x, y) {
  const joint = new THREE.Group();
  joint.position.set(x, y, 0);
  parent.add(joint);
  return joint;
}

function makeLeg(add, root, x, pants, sole, upper, suit) {
  const leg = makeJoint(root, x, 0.76);
  add(leg, "limb", [0.202, 0.62, 0.205], [0, -0.31, 0], pants);
  const shoe = add(leg, "shoe", [0.195, 0.132, 0.34], [0, -0.694, 0.055], sole);
  // The upper and sole move together when the shoe is reparented for sitting.
  add(shoe, "shoe", [0.187, 0.102, 0.315], [0, 0.013, 0.002], upper);
  if (!suit) {
    add(shoe, "round", [0.086, 0.015, 0.061], [0, 0.048, 0.069], "#e5e0d4");
    const stripe = add(
      shoe,
      "round",
      [0.012, 0.019, 0.159],
      [Math.sign(x) * 0.081, 0.018, 0],
      "#b9b4b1",
    );
    stripe.rotation.x = 0.18;
  }
  return leg;
}

function makeArm(add, root, x, skin, shirt, trim) {
  const joint = makeJoint(root, x, 1.35);
  const sleeve = add(
    joint,
    "sleeve",
    [0.177, 0.46, 0.186],
    [0, -0.224, 0],
    shirt,
  );
  const hand = add(
    joint,
    "hand",
    [0.109, 0.142, 0.119],
    [0, -0.482, 0.01],
    skin,
  );
  const cuff = add(
    joint,
    "round",
    [0.139, 0.07, 0.141],
    [0, -0.416, 0.002],
    trim,
  );
  return { joint, sleeve, cuff, hand };
}

function addPack(add, torso, crowd) {
  const straps = [
    add(torso, "round", [0.308, 0.374, 0.193], [0, 0.021, -0.178], pack),
  ];
  add(torso, "round", [0.276, 0.108, 0.167], [0, 0.157, -0.187], "#525166");
  add(torso, "round", [0.229, 0.135, 0.045], [0, -0.053, -0.266], "#4a4a5f");
  add(torso, "round", [0.137, 0.012, 0.019], [0, -0.036, -0.289], "#887d91");
  add(torso, "round", [0.043, 0.038, 0.02], [0, 0.088, -0.268], "#b29986");
  for (const side of [-1, 1]) {
    const strap = add(
      torso,
      "round",
      [0.035, 0.267, 0.057],
      [side * 0.146, 0.089, 0.139],
      pack,
    );
    strap.rotation.z = side * -0.085;
    straps.push(strap);
  }
  if (!crowd) combineCharacterParts(straps);
}

/** Original faceted people with animation joints and feet at local Y=0. */
export function createCharacter({
  shirt = "#7446cf",
  skin = "#c79169",
  hair = "#282329",
  pants = "#283347",
  suit = false,
  hat = false,
  hairStyle = "swept",
  outfit = "jacket",
  backpack = false,
  glasses = false,
  crowd = false,
  avatar,
} = {}) {
  const root = new THREE.Group();
  const add = (parent, shape, dimensions, position, color) =>
    addCharacterPart(parent, shape, dimensions, position, color, crowd);
  const trim = tinted(shirt, "#27223c", 0.53);
  const seam = tinted(shirt, "#e1d5d8", 0.15);
  const torso = add(root, "body", [0.495, 0.588, 0.318], [0, 1.09, 0], shirt);
  const waist = add(root, "round", [0.366, 0.151, 0.244], [0, 0.782, 0], pants);
  const soles = suit ? "#4c4545" : canvas;
  const uppers = suit ? "#302a30" : tinted(pants, "#34556b", 0.46);
  const leftLeg = makeLeg(add, root, -0.111, pants, soles, uppers, suit);
  const rightLeg = makeLeg(add, root, 0.111, pants, soles, uppers, suit);
  const left = makeArm(add, root, -0.276, skin, shirt, suit ? canvas : trim);
  const right = makeArm(add, root, 0.276, skin, shirt, suit ? canvas : trim);
  const neck = add(
    root,
    "round",
    [0.117, 0.134, 0.132],
    [0, 1.444, -0.001],
    skin,
  );
  const faceOptions = { skin, hair, hairStyle, hat, trim, crowd, glasses };
  const standardFace = buildCharacterFace(add, root, faceOptions);
  const faces = [standardFace];
  if (avatar) {
    const femaleFace = buildCharacterFace(add, root, {
      ...faceOptions,
      hairStyle: "shoulder",
    });
    femaleFace.face.visible = avatar === "female";
    standardFace.face.visible = !femaleFace.face.visible;
    faces.push(femaleFace);
  }
  const shirtParts = [torso, left.sleeve, right.sleeve];
  const trimParts = suit ? [] : [left.cuff, right.cuff];
  const seamParts = [];

  if (suit) {
    const buttonFront = add(
      torso,
      "body",
      [0.181, 0.333, 0.034],
      [0, 0.108, 0.15],
      "#edebe3",
    );
    buttonFront.rotation.z = Math.PI;
    const tie = add(
      torso,
      "limb",
      [0.038, 0.235, 0.027],
      [0, 0.103, 0.172],
      "#916077",
    );
    tie.rotation.z = Math.PI;
    for (const side of [-1, 1]) {
      const lapel = add(
        torso,
        "limb",
        [0.067, 0.217, 0.025],
        [side * 0.087, 0.129, 0.151],
        seam,
      );
      lapel.rotation.z = side * -0.32;
    }
    add(
      right.joint,
      "round",
      [0.258, 0.217, 0.116],
      [0, -0.66, 0.016],
      "#594638",
    );
    add(
      right.joint,
      "round",
      [0.112, 0.061, 0.05],
      [0, -0.544, 0.012],
      "#7f6a51",
    );
  } else if (outfit === "hoodie") {
    shirtParts.push(
      add(torso, "round", [0.254, 0.197, 0.183], [0, 0.222, -0.115], shirt),
    );
    const hoodRim = add(
      torso,
      "round",
      [0.218, 0.082, 0.052],
      [0, 0.239, -0.199],
      trim,
    );
    trimParts.push(hoodRim);
    shirtParts.push(
      add(torso, "round", [0.25, 0.103, 0.055], [0, -0.111, 0.137], shirt),
    );
    for (const side of [-1, 1]) {
      const pocketEdge = add(
        torso,
        "round",
        [0.034, 0.069, 0.023],
        [side * 0.099, -0.103, 0.158],
        seam,
      );
      pocketEdge.rotation.z = side * -0.47;
      seamParts.push(pocketEdge);
    }
    for (const side of [-1, 1]) {
      const cord = add(
        torso,
        "round",
        [0.018, 0.09, 0.018],
        [side * 0.057, 0.153, 0.152],
        canvas,
      );
      cord.rotation.z = side * 0.14;
    }
  } else if (outfit === "puffer") {
    const padding = tinted(shirt, "#ecdaca", 0.12);
    for (const y of [-0.145, -0.032, 0.081, 0.194]) {
      add(
        torso,
        "round",
        [0.397 + y * 0.18, 0.112, 0.079],
        [0, y, 0.12],
        padding,
      );
    }
    add(torso, "round", [0.02, 0.377, 0.03], [0, 0.03, 0.164], trim);
  } else if (outfit === "apron") {
    add(torso, "body", [0.267, 0.374, 0.046], [0, -0.023, 0.154], "#3c5d4d");
    add(torso, "round", [0.166, 0.063, 0.038], [0, -0.091, 0.179], "#547361");
  } else {
    seamParts.push(
      add(torso, "body", [0.22, 0.102, 0.185], [0, 0.229, 0.004], seam),
    );
    if (outfit === "jacket") {
      trimParts.push(
        add(torso, "round", [0.026, 0.363, 0.022], [0, 0.01, 0.156], trim),
      );
      seamParts.push(
        add(torso, "round", [0.075, 0.032, 0.021], [-0.12, 0.083, 0.155], seam),
      );
    } else {
      add(torso, "round", [0.365, 0.045, 0.238], [0, -0.23, 0.004], trim);
    }
  }
  if (backpack) addPack(add, torso, crowd);

  root.userData = {
    leftLeg,
    rightLeg,
    leftArm: left.joint,
    rightArm: right.joint,
    torso,
    face: standardFace.face,
    faces,
    shirt,
    shirtParts,
    trimParts,
    seamParts,
    appearance: { shirt, skin, hair, pants, avatar },
    skinParts: [neck, left.hand, right.hand],
    pantsParts: [waist, leftLeg.children[0], rightLeg.children[0]],
    shoeUppers: suit
      ? []
      : [leftLeg.children[1].children[0], rightLeg.children[1].children[0]],
  };
  return root;
}

export function createCampusAvatar(shirt = defaultCampusAppearance.shirt) {
  const appearance = typeof shirt === "string" ? { shirt } : shirt;
  return createCharacter({
    ...readCampusAppearance(appearance),
    outfit: "hoodie",
    backpack: true,
  });
}

export function setCharacterShirt(character, color) {
  const { shirtParts, trimParts, seamParts } = character.userData;
  for (const part of shirtParts) part.material = characterMaterial(color);
  for (const part of trimParts)
    part.material = characterMaterial(tinted(color, "#27223c", 0.53));
  for (const part of seamParts)
    part.material = characterMaterial(tinted(color, "#e1d5d8", 0.15));
  character.userData.shirt = color;
  character.userData.appearance.shirt = color;
}

export function setCharacterAppearance(character, value) {
  const appearance = readCampusAppearance(value);
  const { shirt, skin, hair, pants, avatar } = appearance;
  const { faces, skinParts, pantsParts, shoeUppers } = character.userData;
  setCharacterShirt(character, shirt);
  for (const part of skinParts) part.material = characterMaterial(skin);
  const hairHighlight = characterMaterial(tinted(hair, "#b99671", 0.15));
  const lipsMaterial = characterMaterial(tinted(skin, "#884b4a", 0.43));
  for (const head of faces) {
    for (const part of head.skinParts) part.material = characterMaterial(skin);
    for (const part of head.hairParts) part.material = characterMaterial(hair);
    for (const part of head.hairLight) part.material = hairHighlight;
    head.lips.material = lipsMaterial;
  }
  if (faces.length === 2) {
    faces[0].face.visible = avatar === "male";
    faces[1].face.visible = avatar === "female";
  }
  for (const part of pantsParts) part.material = characterMaterial(pants);
  for (const part of shoeUppers)
    part.material = characterMaterial(tinted(pants, "#34556b", 0.46));
  character.userData.appearance = appearance;
}

export function poseSeated(character) {
  const { leftLeg, rightLeg, leftArm, rightArm } = character.userData;
  const standingY = character.position.y;
  const leftArmAngle = leftArm.rotation.x;
  const rightArmAngle = rightArm.rotation.x;
  character.position.y -= 0.18;
  const resetLegs = [leftLeg, rightLeg].map((leg) => {
    const [thigh, shoe] = leg.children;
    const thighY = thigh.position.y;
    const thighScale = thigh.scale.y;
    const shoePosition = shoe.position.clone();
    const legAngle = leg.rotation.x;
    thigh.scale.y *= 0.34 / 0.62;
    thigh.position.y = -0.17;
    leg.rotation.x = -1.4;
    const knee = new THREE.Group();
    knee.position.y = -0.34;
    knee.rotation.x = 1.4;
    const shin = addCharacterPart(
      knee,
      "limb",
      [0.174, 0.39, 0.183],
      [0, -0.195, 0],
      thigh.material.color.getStyle(),
    );
    shin.castShadow = thigh.castShadow;
    shoe.position.set(0, -0.43, 0.055);
    knee.add(shoe);
    leg.add(knee);
    return () => {
      leg.remove(knee);
      leg.add(shoe);
      shoe.position.copy(shoePosition);
      thigh.position.y = thighY;
      thigh.scale.y = thighScale;
      leg.rotation.x = legAngle;
      shin.geometry.dispose();
    };
  });
  leftArm.rotation.x = -0.6;
  rightArm.rotation.x = -0.6;
  return () => {
    for (const reset of resetLegs) reset();
    character.position.y = standingY;
    leftArm.rotation.x = leftArmAngle;
    rightArm.rotation.x = rightArmAngle;
  };
}
