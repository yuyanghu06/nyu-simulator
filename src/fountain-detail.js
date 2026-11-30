import * as THREE from "three";
import { FOUNTAIN_WATER_HEIGHT } from "./fountain-stone.js";
import { addAnimatedWater } from "./fountain-water.js";

export function createFountainDetail(world, light) {
  const oldFountain = world.root.getObjectByName(
    "Simple_mapped_Washington_Square_fountain",
  );
  if (oldFountain) oldFountain.visible = false;
  const [x, , z] = world.fountainCenter;
  const root = new THREE.Group();
  root.name = "Washington Square fountain water";
  root.position.set(x, FOUNTAIN_WATER_HEIGHT, z);

  const time = { value: 0 };
  addAnimatedWater(root, time, light);
  return {
    root,
    update(elapsed) {
      time.value = elapsed;
    },
  };
}
