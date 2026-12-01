import * as THREE from "three";
import { combineCharacterParts, tinted } from "./character-shapes.js";
import { buildLongHair } from "./character-hair.js";

export function buildCharacterFace(
  add,
  root,
  { skin, hair, hairStyle, hat, trim, crowd, glasses },
) {
  const face = new THREE.Group();
  face.position.y = 1.62;
  root.add(face);
  const longHair = hairStyle === "shoulder";
  const skinParts = [
    add(
      face,
      "head",
      [longHair ? 0.254 : 0.264, 0.325, 0.231],
      [0, -0.024, 0.006],
      skin,
    ),
    add(
      face,
      "round",
      longHair ? [0.036, 0.046, 0.049] : [0.044, 0.054, 0.058],
      [0, -0.029, 0.122],
      skin,
    ),
  ];
  const eyes = [];
  const hairParts = [];
  for (const side of [-1, 1]) {
    skinParts.push(
      add(
        face,
        "round",
        [0.046, 0.071, 0.039],
        [side * 0.124, -0.024, 0.011],
        skin,
      ),
    );
    eyes.push(
      add(
        face,
        "round",
        longHair ? [0.031, 0.026, 0.012] : [0.025, 0.021, 0.012],
        [side * 0.055, 0.007, 0.124],
        "#332934",
      ),
    );
    const brow = add(
      face,
      "round",
      [longHair ? 0.044 : 0.052, longHair ? 0.01 : 0.014, 0.017],
      [side * 0.056, 0.039, 0.124],
      hair,
    );
    brow.rotation.z = side * 0.15;
    hairParts.push(brow);
  }
  const lips = add(
    face,
    "round",
    longHair ? [0.054, 0.019, 0.017] : [0.061, 0.013, 0.017],
    [0, -0.065, 0.119],
    tinted(skin, "#884b4a", 0.43),
  );

  const hairLight = [];
  const sheen = tinted(hair, "#b99671", 0.15);
  if (longHair) {
    const { base, gloss } = buildLongHair(face, hair, sheen);
    hairParts.push(...base);
    hairLight.push(gloss);
    const barrette = add(
      face,
      "round",
      [0.061, 0.016, 0.017],
      [-0.094, 0.107, 0.135],
      "#d8ad66",
    );
    barrette.rotation.z = 0.58;
    add(
      face,
      "round",
      [0.028, 0.032, 0.023],
      [0.132, -0.052, 0.066],
      "#e8c683",
    );
  } else {
    const bob = hairStyle === "bob";
    hairParts.push(
      add(
        face,
        "head",
        [0.268, bob ? 0.298 : 0.192, 0.178],
        [0, bob ? -0.005 : 0.049, -0.067],
        hair,
      ),
      add(face, "round", [0.286, 0.125, 0.239], [0, 0.118, -0.015], hair),
    );
    if (hairStyle === "curls") {
      for (let i = 0; i < 4; i++) {
        const clump = add(
          face,
          "round",
          [0.094, 0.073, 0.118],
          [-0.086 + i * 0.054, 0.121 + (i % 2) * 0.013, 0.055],
          sheen,
        );
        clump.rotation.y = (i - 1.5) * 0.33;
        hairLight.push(clump);
      }
    } else {
      const part = hairStyle === "crop" ? 0.025 : -0.04;
      const forelock = add(
        face,
        "round",
        [bob ? 0.225 : 0.173, 0.059, 0.075],
        [part, 0.085, 0.087],
        hair,
      );
      forelock.rotation.z = bob ? 0.03 : 0.23;
      hairParts.push(forelock);
      const light = add(
        face,
        "round",
        [0.112, 0.044, 0.113],
        [part, 0.141, 0.046],
        sheen,
      );
      light.rotation.z = bob ? 0.05 : 0.29;
      hairLight.push(light);
    }
  }
  if (hat) {
    const knit = hat === "beanie";
    add(
      face,
      "round",
      [0.298, knit ? 0.141 : 0.098, 0.25],
      [0, 0.18, -0.006],
      trim,
    );
    add(
      face,
      "round",
      [0.297, 0.035, knit ? 0.254 : 0.163],
      [0, 0.138, knit ? -0.004 : 0.104],
      tinted(trim, "#f1dbc1", 0.18),
    );
  }
  if (glasses) {
    const frames = [];
    for (const side of [-1, 1]) {
      for (const edge of [-1, 1]) {
        frames.push(
          add(
            face,
            "round",
            [0.079, 0.014, 0.011],
            [side * 0.063, 0.007 + edge * 0.026, 0.136],
            "#493941",
          ),
          add(
            face,
            "round",
            [0.015, 0.052, 0.013],
            [side * 0.063 + edge * 0.037, 0.007, 0.136],
            "#493941",
          ),
        );
      }
    }
    frames.push(
      add(face, "round", [0.047, 0.01, 0.011], [0, 0.011, 0.142], "#493941"),
    );
    if (!crowd) combineCharacterParts(frames);
  }
  if (!crowd) {
    for (const group of [skinParts, eyes, hairParts, hairLight]) {
      if (group.length > 1) combineCharacterParts(group);
      group.length = 1;
    }
  }
  return { face, lips, skinParts, hairParts, hairLight };
}
