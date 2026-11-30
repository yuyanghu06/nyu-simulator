import * as THREE from "three";

// Loops follow the broad paved approaches from the arch to the fountain and
// the performers. Keep groups to the sides of each walking lane.
const lanes = [
  {
    speed: 1.38,
    points: [
      [13, -37],
      [17, -37.4],
      [18.5, -34.8],
      [16.6, -32.7],
      [12.8, -34.1],
    ],
  },
  {
    speed: 1.23,
    points: [
      [25, -55.3],
      [29.7, -55.1],
      [30.4, -52.6],
      [28.8, -50.7],
      [25.2, -51],
    ],
  },
  {
    speed: 1.5,
    points: [
      [7.1, -25],
      [10.4, -25.2],
      [12.3, -23.7],
      [10.9, -20.8],
      [7, -21.7],
    ],
  },
  {
    speed: 1.36,
    points: [
      [-13, -21],
      [-8, -21.3],
      [-7.8, -17.8],
      [-10.5, -16.8],
      [-13.4, -18.1],
    ],
  },
  {
    speed: 1.58,
    points: [
      [3.8, -7.1],
      [6.9, -8.4],
      [7.6, -5.7],
      [5.4, -4.7],
      [4.2, -5.5],
    ],
  },
  {
    speed: 1.28,
    points: [
      [-7.1, 14.2],
      [-3.1, 13.7],
      [-1.8, 15.6],
      [-2.9, 18.2],
      [-7.4, 17.5],
    ],
  },
  {
    speed: 1.43,
    points: [
      [1.8, 8.1],
      [4.8, 6.7],
      [6.2, 8.6],
      [4.2, 10],
      [2.9, 10.1],
    ],
  },
  {
    speed: 1.32,
    points: [
      [-24.1, 20],
      [-20.6, 19.7],
      [-18.8, 21.8],
      [-20.3, 24.2],
      [-24.1, 23.8],
    ],
  },
  {
    speed: 1.48,
    points: [
      [-36.2, 14.1],
      [-31.2, 13.9],
      [-30.8, 16.8],
      [-32.8, 18.3],
      [-36.1, 17.9],
    ],
  },
];

const gatherings = [
  ["clap", -31.5, 26, -38, 23],
  ["photo", -32, 28, -38, 23],
  ["watch", -29.5, 26.5, -38, 23],
  ["chat", 23, -32, 24.4, -31],
  ["chat", 24.4, -31, 23, -32],
  ["photo", 25.2, -29.5, 20, -46],
  ["chat", 1.5, 12.5, 3.5, 12.8],
  ["chat", 3.5, 12.8, 1.5, 12.5],
  ["watch", -8, 11.8, -10.6, -0.8],
  ["chat", 7.1, 0, 8.3, -1],
  ["chat", 8.3, -1, 7, -1],
  ["watch", 6.8, -2, 8.3, -1],
  ["phone", 13, 33, 14.2, 33],
  ["chat", 14.2, 33, 13, 33],
];

const paving = new Set([
  "Park_paving",
  "Mapped_walk_surface",
  "Fountain stone apron",
]);

function floorAt(collision, x, z) {
  const ground = collision.sampleGround(x, z);
  if (!ground || !paving.has(ground.name)) return null;
  const { y } = ground;
  return collision.isBlocked(x, z, 0.55, { bottom: y, top: y + 2.15 })
    ? null
    : y;
}

function pavedLoop(collision, points) {
  const curve = new THREE.CatmullRomCurve3(
    points.map(([x, z]) => new THREE.Vector3(x, 0, z)),
    true,
  );
  const length = curve.getLength();
  const steps = Math.ceil(length / 0.22);
  const samples = [];
  for (let i = 0; i < steps; i++) {
    const point = curve.getPointAt(i / steps);
    const floor = floorAt(collision, point.x, point.z);
    if (floor === null) return null;
    point.y = floor;
    samples.push(point);
  }
  return { length, samples };
}

export function createParkCrowdLayout(collision) {
  const people = [];
  lanes.forEach(({ speed, points }, i) => {
    const route = pavedLoop(collision, points);
    if (!route) return;
    const phase = ((i + 1) * 0.618) % 1;
    // Fixed spacing lets each pair share a lane, without overtaking or stacking.
    people.push(
      { activity: "walk", route, speed, phase },
      { activity: "walk", route, speed, phase: (phase + 0.46) % 1 },
    );
  });
  for (const [activity, x, z, faceX, faceZ] of gatherings) {
    const y = floorAt(collision, x, z);
    if (y !== null)
      people.push({
        activity,
        floor: new THREE.Vector3(x, y, z),
        facing: Math.atan2(faceX - x, faceZ - z),
      });
  }
  return people;
}
