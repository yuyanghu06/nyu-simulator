import * as THREE from "three";
import {
  addCharacterPart,
  characterMaterial,
  combineCharacterParts,
} from "./character-shapes.js";

const ink = "#2c2b35";
const canvas = "#dfdfd7";
const pack = "#343548";

function tinted(color, tint, amount) {
  return (
    "#" +
    new THREE.Color(color).lerp(new THREE.Color(tint), amount).getHexString()
  );
}

function makeJoint(parent, x, y) {
  const joint = new THREE.Group();
  joint.position.set(x, y, 0);
  parent.add(joint);
  return joint;
}

function makeLeg(add, root, x, pants, sole, upper) {
  const leg = makeJoint(root, x, 0.76);
  add(leg, "limb", [0.202, 0.62, 0.205], [0, -0.31, 0], pants);
  const shoe = add(leg, "shoe", [0.195, 0.132, 0.34], [0, -0.694, 0.055], sole);
  // The upper and sole move together when the shoe is reparented for sitting.
  add(shoe, "shoe", [0.187, 0.102, 0.315], [0, 0.013, 0.002], upper);
  return leg;
}

function makeArm(add, root, x, skin, shirt, trim) {
  const joint = makeJoint(root, x, 1.35);
  const sleeve = add(
    joint,
    "limb",
    [0.177, 0.46, 0.186],
    [0, -0.224, 0],
    shirt,
  );
  add(joint, "round", [0.122, 0.15, 0.13], [0, -0.482, 0.01], skin);
  const cuff = add(
    joint,
    "round",
    [0.139, 0.07, 0.141],
    [0, -0.416, 0.002],
    trim,
  );
  return { joint, sleeve, cuff };
}

function addFace(add, root, { skin, hair, hairStyle, hat, trim, crowd }) {
  const face = new THREE.Group();
  face.position.y = 1.62;
  root.add(face);
  const skinParts = [
    add(face, "head", [0.258, 0.353, 0.237], [0, -0.015, 0.008], skin),
    add(face, "limb", [0.048, 0.052, 0.036], [0, -0.027, 0.129], skin),
  ];
  const eyes = [];
  for (const side of [-1, 1]) {
    skinParts.push(
      add(
        face,
        "round",
        [0.042, 0.073, 0.049],
        [side * 0.121, -0.024, 0.001],
        skin,
      ),
    );
    eyes.push(
      add(
        face,
        "round",
        [0.02, 0.026, 0.011],
        [side * 0.055, 0.011, 0.126],
        ink,
      ),
    );
  }
  const lipTone = tinted(skin, "#884b4a", 0.43);
  add(face, "round", [0.057, 0.014, 0.014], [0, -0.064, 0.123], lipTone);
  const hairBack =
    hairStyle === "bob"
      ? add(face, "head", [0.27, 0.294, 0.158], [0, -0.004, -0.064], hair)
      : add(face, "head", [0.259, 0.17, 0.173], [0, 0.056, -0.055], hair);
  const cap = add(face, "round", [0.27, 0.12, 0.244], [0, 0.134, -0.006], hair);
  const hairParts = [hairBack, cap];
  if (hairStyle === "swept") {
    cap.rotation.z = -0.15;
    cap.rotation.x = -0.14;
    const fringe = add(
      face,
      "round",
      [0.147, 0.064, 0.11],
      [-0.051, 0.093, 0.075],
      hair,
    );
    fringe.rotation.z = 0.32;
    hairParts.push(fringe);
  }
  if (hat) {
    const knit = hat === "beanie";
    add(
      face,
      "round",
      [0.292, knit ? 0.136 : 0.1, 0.253],
      [0, 0.183, -0.004],
      trim,
    );
    if (!knit) add(face, "round", [0.245, 0.034, 0.18], [0, 0.149, 0.11], trim);
  }
  if (!crowd) {
    combineCharacterParts(skinParts);
    combineCharacterParts(eyes);
    combineCharacterParts(hairParts);
  }
  return face;
}

function addPack(add, torso, crowd) {
  const straps = [
    add(torso, "round", [0.309, 0.405, 0.195], [0, 0.035, -0.176], pack),
  ];
  add(torso, "round", [0.242, 0.145, 0.045], [0, -0.049, -0.266], "#515064");
  add(torso, "round", [0.046, 0.047, 0.021], [0, 0.038, -0.274], "#c6a676");
  for (const side of [-1, 1]) {
    const strap = add(
      torso,
      "round",
      [0.044, 0.277, 0.066],
      [side * 0.133, 0.084, 0.145],
      pack,
    );
    strap.rotation.z = side * -0.12;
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
  crowd = false,
} = {}) {
  const root = new THREE.Group();
  const add = (parent, shape, dimensions, position, color) =>
    addCharacterPart(parent, shape, dimensions, position, color, crowd);
  const trim = tinted(shirt, "#27223c", 0.53);
  const seam = tinted(shirt, "#e1d5d8", 0.15);
  const torso = add(root, "body", [0.495, 0.588, 0.318], [0, 1.09, 0], shirt);
  add(root, "round", [0.366, 0.151, 0.244], [0, 0.782, 0], pants);
  const soles = suit ? "#4c4545" : canvas;
  const uppers = suit ? "#302a30" : tinted(pants, "#34556b", 0.46);
  const leftLeg = makeLeg(add, root, -0.111, pants, soles, uppers);
  const rightLeg = makeLeg(add, root, 0.111, pants, soles, uppers);
  const left = makeArm(add, root, -0.276, skin, shirt, suit ? canvas : trim);
  const right = makeArm(add, root, 0.276, skin, shirt, suit ? canvas : trim);
  add(root, "round", [0.117, 0.134, 0.132], [0, 1.444, -0.001], skin);
  const face = addFace(add, root, { skin, hair, hairStyle, hat, trim, crowd });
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
    seamParts.push(
      add(torso, "round", [0.239, 0.092, 0.044], [0, -0.123, 0.137], seam),
    );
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
    }
  }
  if (backpack) addPack(add, torso, crowd);

  root.userData = {
    leftLeg,
    rightLeg,
    leftArm: left.joint,
    rightArm: right.joint,
    torso,
    face,
    shirt,
    shirtParts,
    trimParts,
    seamParts,
  };
  return root;
}

export function createCampusAvatar(shirt = "#7a43d1") {
  return createCharacter({ shirt, outfit: "hoodie", backpack: true });
}

export function setCharacterShirt(character, color) {
  const { shirtParts, trimParts, seamParts } = character.userData;
  for (const part of shirtParts) part.material = characterMaterial(color);
  for (const part of trimParts)
    part.material = characterMaterial(tinted(color, "#27223c", 0.53));
  for (const part of seamParts)
    part.material = characterMaterial(tinted(color, "#e1d5d8", 0.15));
  character.userData.shirt = color;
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
