import assert from "node:assert/strict";
import { test } from "node:test";
import {
  campusAppearancePalettes,
  createCampusAvatar,
  defaultCampusAppearance,
  setCharacterAppearance,
} from "../src/characters.js";

test("changing female hair color recolors every visible piece of the old base color", () => {
  const avatar = createCampusAvatar({ avatar: "female" });
  const oldColor = defaultCampusAppearance.hair.slice(1);
  const blond = campusAppearancePalettes.hair.at(-1);
  const hairMeshes = [];
  avatar.traverseVisible((part) => {
    if (part.isMesh && part.material.color.getHexString() === oldColor) {
      hairMeshes.push(part);
    }
  });
  assert.ok(hairMeshes.length > 0, "The model starts with visible black hair");

  setCharacterAppearance(avatar, { avatar: "female", hair: blond });

  for (const part of hairMeshes) {
    assert.equal(part.material.color.getHexString(), blond.slice(1));
  }
});
