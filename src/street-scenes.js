import * as THREE from "three";
import { boxObstacle, circleObstacle } from "./prop-obstacle.js";
import { animateStreetCharacter } from "./park-crowd-poses.js";
import {
  createCafe,
  createChess,
  createPerformers,
  createFinance,
  createResident,
  createPigeon,
  character,
  addFloatingText,
  box,
} from "./scene-props.js";

const cafeLabelHeight = 3.85;

/** Fictional neighborhood scenes; no real people or live data are represented. */
export function createStreetScenes(
  scene,
  collision,
  { touchControls = false } = {},
) {
  const characters = [];
  const points = [];
  const obstacles = [];
  const stories = new Map();
  const speakers = new Map();
  const textScale = touchControls ? 0.82 : 1;
  let chess;
  const chessPosition = new THREE.Vector3();
  function add(
    id,
    name,
    position,
    description,
    text,
    build,
    { facing, lines, labelHeight = 2.57, speakerIndex = 0 } = {},
  ) {
    const root = new THREE.Group();
    root.name = name;
    if (collision)
      position[1] = collision.groundHeight(position[0], position[2]);
    root.position.set(...position);
    scene.add(root);
    const firstCharacter = characters.length;
    const props = build(root, characters);
    const speaker =
      props?.opponent ?? characters[firstCharacter + speakerIndex];
    speakers.set(id, speaker.userData.face);
    const label = lines
      ? addFloatingText(props?.root ?? root, lines, labelHeight, textScale)
      : null;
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
    if (id === "chess") {
      chess = { root: props.root, board: props.board, label };
      chess.root.getWorldPosition(chessPosition);
    }
    // Children built on characters travel with their body collision, while
    // the cart canopy and counter keep their individual heights.
    const furnitureRoots = id === "chess" ? [root, props.root] : [root];
    for (const furniture of furnitureRoots) {
      for (const part of furniture.children) {
        if (!part.isMesh) continue;
        part.geometry.computeBoundingBox();
        const bounds = part.geometry.boundingBox
          .clone()
          .applyMatrix4(part.matrix);
        if (bounds.max.y <= 0.08) continue;
        obstacles.push(
          boxObstacle(bounds, furniture.matrixWorld, {
            source: `Scene: ${id}`,
          }),
        );
      }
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
    {
      facing: -0.58,
      lines: ["CEREMONIAL CHAOS", "$12 MATCHA", "OAT MILK +$2"],
      labelHeight: cafeLabelHeight,
      speakerIndex: 1,
    },
  );
  add(
    "chess",
    "The Chess Regulars",
    [-78, 0.725, -38.5],
    "An open stool for a game of park chess.",
    "“I don’t have a place of my own right now. I do have mate in three. Sit down if you want a game.”",
    createChess,
    {
      facing: -1.05,
      lines: ["PARK CHESS"],
      labelHeight: 2.13,
    },
  );
  add(
    "matcha-north",
    "Rent Is Due Matcha",
    [-106.5, 0.16, -148.5],
    "$14 strawberry matcha. Rent is apparently everyone’s problem.",
    "“Our strawberry cloud matcha is fourteen dollars. You’re paying for the experience of wondering how it costs fourteen dollars.”",
    (root, people) => createCafe(root, people, { color: "#b98d99" }),
    {
      facing: -0.58,
      lines: ["RENT IS DUE", "$14 CLOUD MATCHA", "STRAWBERRY +$3"],
      labelHeight: cafeLabelHeight,
      speakerIndex: 1,
    },
  );
  add(
    "performers",
    "Park Frequency",
    [-38, 0.76, 23],
    "A folk guitarist and a hoop dancer making the park their stage.",
    "“The set starts whenever the park says it starts. The pigeon department is our opening act.”",
    createPerformers,
    { lines: ["PARK FREQUENCY", "NO TICKETS. JUST VIBES."], speakerIndex: 1 },
  );
  add(
    "stern",
    "The Finance Circle",
    [115, 3.0, 195],
    "Suits, iced coffee, and an urgent networking conversation.",
    "“We should grab coffee and circle back. Are you recruiting? No? Amazing. Let’s connect anyway.”",
    createFinance,
    { lines: ["STERN NETWORKING", "CIRCLE BACK IRL"], speakerIndex: 2 },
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
      box(root, 0.35, 0.45, 0.23, "#b89b71", 0.7, 0.23, 0);
    },
    { lines: ["THE PIGEON DEPARTMENT", "NO APPOINTMENT NEEDED"] },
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
      let distance = Math.hypot(
        position.x - point.position[0],
        position.z - point.position[2],
      );
      if (point.id === "chess")
        distance = Math.min(
          distance,
          Math.hypot(
            position.x - chessPosition.x,
            position.z - chessPosition.z,
          ),
        );
      if (distance < 5 && (!result || distance < result.distance))
        result = {
          id: point.id,
          name: point.name,
          distance,
          speaker: speakers.get(point.id),
        };
    }
    return result;
  }
  return {
    chess,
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
      characters.forEach((person, i) =>
        animateStreetCharacter(person, time, i),
      );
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
