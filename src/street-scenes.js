import * as THREE from "three";
import { boxObstacle, circleObstacle } from "./prop-obstacle.js";
import {
  createCafe,
  createChess,
  createPerformers,
  createFinance,
  createResident,
  createPigeon,
  character,
  sign,
  box,
} from "./scene-props.js";

/** Fictional neighborhood scenes; no real people or live data are represented. */
export function createStreetScenes(scene, collision) {
  const characters = [];
  const points = [];
  const obstacles = [];
  const stories = new Map();
  function add(id, name, position, description, text, build, facing) {
    const root = new THREE.Group();
    root.name = name;
    if (collision)
      position[1] = collision.groundHeight(position[0], position[2]);
    root.position.set(...position);
    scene.add(root);
    const firstCharacter = characters.length;
    build(root, characters);
    const point = { id, name, position, description };
    if (facing !== undefined) {
      root.rotation.y = facing;
      point.spawn = [
        position[0] + Math.sin(facing) * 3.6,
        position[1],
        position[2] + Math.cos(facing) * 3.6,
      ];
    }
    root.updateWorldMatrix(true, true);
    // Children built on characters travel with their body collision, while
    // the cart canopy, counter and signs keep their individual heights.
    for (const part of root.children) {
      if (!part.isMesh) continue;
      part.geometry.computeBoundingBox();
      const bounds = part.geometry.boundingBox
        .clone()
        .applyMatrix4(part.matrix);
      if (bounds.max.y <= 0.08) continue;
      obstacles.push(
        boxObstacle(bounds, root.matrixWorld, { source: `Scene: ${id}` }),
      );
    }
    for (const person of characters.slice(firstCharacter)) {
      const bounds = new THREE.Box3().setFromObject(person, true);
      const source = `Character: ${id}`;
      if (person.userData.performer) {
        const { x, y, z } = person.getWorldPosition(new THREE.Vector3());
        // The dancer turns in place. A circle covers the hoop and the full
        // outward arm swing at every heading.
        obstacles.push(circleObstacle(x, z, 0.91, y, y + 1.9, { source }));
      } else {
        bounds.expandByScalar(0.025);
        obstacles.push(boxObstacle(bounds, undefined, { source }));
      }
    }
    points.push(point);
    stories.set(id, text);
    return root;
  }
  add(
    "matcha",
    "Ceremonial Chaos Matcha",
    [72, 0.16, 137],
    "$12 matcha, plus the oat-milk tax.",
    "“That’s twelve dollars. Oat milk is two more. The tip screen will ask you a very personal question.”",
    createCafe,
    -0.58,
  );
  add(
    "chess",
    "The Chess Regulars",
    [-145, 0.76, -5],
    "Two unhoused neighbors, one very serious chess game.",
    "“I don’t have a place of my own right now. I do have mate in three. Sit down if you want a game.”",
    createChess,
  );
  add(
    "matcha-north",
    "Rent Is Due Matcha",
    [-106.5, 0.16, -148.5],
    "$14 strawberry matcha. Rent is apparently everyone’s problem.",
    "“Our strawberry cloud matcha is fourteen dollars. You’re paying for the experience of wondering how it costs fourteen dollars.”",
    (root, people) =>
      createCafe(root, people, {
        color: "#b98d99",
        lines: ["RENT IS DUE", "$14 CLOUD MATCHA", "STRAWBERRY +$3"],
      }),
    -0.58,
  );
  add(
    "performers",
    "Park Frequency",
    [-38, 0.76, 23],
    "A folk guitarist and a hoop dancer making the park their stage.",
    "“The set starts whenever the park says it starts. The pigeon department is our opening act.”",
    createPerformers,
  );
  add(
    "stern",
    "The Finance Circle",
    [115, 3.0, 195],
    "Suits, iced coffee, and an urgent networking conversation.",
    "“We should grab coffee and circle back. Are you recruiting? No? Amazing. Let’s connect anyway.”",
    createFinance,
  );
  add(
    "corner",
    "Riley, the Corner Regular",
    [-181, 0.16, -39],
    "A neighborhood regular taking a break by the park.",
    "“I’ve been sleeping outside lately. This corner has good people-watching. The chess guys will give you a better welcome than any campus tour.”",
    createResident,
  );
  const pigeonRoot = add(
    "pigeons",
    "The Pigeon Man",
    [-34, 0.76, -27],
    "Local man. Unreasonably large bird network.",
    "“Some people network on LinkedIn. I have a more responsive platform.”",
    (root, people) => {
      people.push(
        character(
          root,
          { shirt: "#586b69", pants: "#44484d", hair: "#b7b2a5", hat: true },
          0,
          0,
          0.6,
        ),
      );
      sign(root, ["THE PIGEON DEPARTMENT", "NO APPOINTMENT NEEDED"], {
        x: -2,
        y: 0.65,
        z: 0,
        width: 2.1,
        color: "#d6d9ca",
        ink: "#3b5150",
      });
      box(root, 0.35, 0.45, 0.23, "#b89b71", 0.7, 0.23, 0);
    },
  );
  collision?.addObstacles(obstacles);
  const birds = Array.from({ length: 22 }, (_, i) => {
    const bird = createPigeon();
    // The flock moves away from its starting positions after the sun shadow is cached.
    bird.traverse((object) => {
      object.castShadow = false;
    });
    bird.userData.angle = i * 2.39996;
    bird.userData.radius = 1.5 + (i % 6) * 0.55;
    pigeonRoot.add(bird);
    return bird;
  });
  let flockTime = 0;
  function nearby(position) {
    let result = null;
    for (const point of points) {
      const distance = Math.hypot(
        position.x - point.position[0],
        position.z - point.position[2],
      );
      if (distance < 5 && (!result || distance < result.distance))
        result = {
          id: point.id,
          name: point.name,
          distance,
          prompt: point.id === "pigeons" ? "Call the pigeons" : "Say hello",
        };
    }
    return result;
  }
  return {
    characters,
    obstacles,
    points,
    nearby,
    interact(position) {
      const target = nearby(position);
      if (!target) return null;
      if (target.id === "pigeons") flockTime = 14;
      return { title: target.name, text: stories.get(target.id) };
    },
    update(dt, time) {
      flockTime = Math.max(0, flockTime - dt);
      characters.forEach((person, i) => {
        const motion = Math.sin(time * 1.7 + i * 0.9);
        person.userData.torso.rotation.z = motion * 0.018;
        if (person.userData.performer) {
          person.userData.leftArm.rotation.z = -0.8 + motion * 0.25;
          person.userData.rightArm.rotation.z = 0.8 + motion * 0.25;
          person.rotation.y = -0.5 + Math.sin(time * 0.8) * 0.4;
        }
      });
      birds.forEach((bird, i) => {
        const flight = Math.min(1, flockTime / 2, (14 - flockTime) / 1.2);
        const flying = flockTime > 0;
        const angle =
          bird.userData.angle +
          (flying
            ? time * (0.65 + i * 0.01)
            : Math.sin(time * 0.45 + i) * 0.15);
        const radius = bird.userData.radius + flight * 2;
        bird.position.set(
          Math.cos(angle) * radius,
          flying ? Math.max(0, flight) * (2.4 + (i % 5) * 0.55) : 0.04,
          Math.sin(angle) * radius,
        );
        bird.rotation.y = -angle + (flying ? Math.PI : i);
        bird.userData.wings.forEach((wing, side) => {
          wing.rotation.z =
            (side ? 1 : -1) * (flying ? Math.sin(time * 19 + i) * 0.95 : 0.3);
        });
      });
    },
  };
}
