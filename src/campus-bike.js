import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export const DEFAULT_BIKE_COLOR = "#664590";
export const CITI_BIKE_COLOR = "#086ccb";

const wheelRadius = 0.329;
const wheelBase = 1.16;
const axleY = wheelRadius + 0.022;
const seatY = 0.94;
const rearAxle = [0, axleY, -wheelBase / 2];
const frontAxle = [0, axleY, wheelBase / 2];
const up = new THREE.Vector3(0, 1, 0);

function tubing(a, b, radius, otherRadius = radius) {
  const from = new THREE.Vector3(...a);
  const to = new THREE.Vector3(...b);
  const direction = to.clone().sub(from);
  const rotation = new THREE.Quaternion().setFromUnitVectors(
    up,
    direction.clone().normalize(),
  );
  return new THREE.CylinderGeometry(otherRadius, radius, direction.length(), 8)
    .applyQuaternion(rotation)
    .translate(...from.lerp(to, 0.5).toArray());
}

const frameMaterials = new Map(
  [DEFAULT_BIKE_COLOR, CITI_BIKE_COLOR].map((color) => [
    color,
    new THREE.MeshStandardMaterial({ color, roughness: 0.43 }),
  ]),
);
const materials = {
  metal: new THREE.MeshStandardMaterial({ color: "#c3cbc6", roughness: 0.42 }),
  grip: new THREE.MeshStandardMaterial({ color: "#282633", roughness: 0.84 }),
  lamp: new THREE.MeshStandardMaterial({
    color: "#f4d7a5",
    emissive: "#e8ba7c",
    emissiveIntensity: 0.33,
  }),
};
function batch(group, material, geometries) {
  const mesh = new THREE.Mesh(mergeGeometries(geometries), material);
  geometries.forEach((geometry) => geometry.dispose());
  group.add(mesh);
  return mesh;
}

function wheel(z) {
  const assembly = new THREE.Group();
  assembly.position.set(0, axleY, z);
  const torus = (radius, thickness) =>
    new THREE.TorusGeometry(radius, thickness, 7, 32).rotateY(Math.PI / 2);
  batch(assembly, materials.grip, [torus(wheelRadius, 0.022)]);
  const parts = [
    torus(wheelRadius - 0.026, 0.014),
    tubing([-0.075, 0, 0], [0.075, 0, 0], 0.031),
  ];
  for (let spoke = 0; spoke < 10; spoke++) {
    const angle = (Math.PI * 2 * spoke) / 10;
    parts.push(
      tubing(
        [spoke % 2 ? 0.044 : -0.044, 0, 0],
        [0, Math.cos(angle) * 0.299, Math.sin(angle) * 0.299],
        0.0036,
      ),
    );
  }
  batch(assembly, materials.metal, parts);
  return assembly;
}

export function createCampusBike(frameColor = DEFAULT_BIKE_COLOR) {
  const root = new THREE.Group();
  root.name = "Campus bicycle";
  root.visible = false;
  const crank = [0, 0.43, -0.04];
  const seatTube = [0, 0.83, -0.23];
  const headTube = [0, 0.79, 0.4];
  const saddle = [0, seatY, -0.23];
  const frame = [
    tubing(crank, seatTube, 0.024),
    tubing(crank, headTube, 0.03),
    tubing(seatTube, headTube, 0.024),
    tubing(headTube, [0, 1.03, 0.36], 0.022),
  ];
  for (const side of [-1, 1]) {
    const rear = [side * 0.065, rearAxle[1], rearAxle[2]];
    const front = [side * 0.061, frontAxle[1], frontAxle[2]];
    frame.push(
      tubing(crank, rear, 0.016),
      tubing(seatTube, rear, 0.014),
      tubing(headTube, front, 0.023, 0.012),
    );
  }
  const frameMesh = batch(root, frameMaterials.get(frameColor), frame);
  batch(root, materials.metal, [
    tubing(seatTube, saddle, 0.018),
    tubing([-0.27, 1.03, 0.385], [0.27, 1.03, 0.385], 0.014),
    tubing([-0.105, crank[1], crank[2]], [0.105, crank[1], crank[2]], 0.052),
  ]);
  batch(root, materials.grip, [
    new THREE.BoxGeometry(0.17, 0.047, 0.29).translate(...saddle),
    tubing([-0.285, 1.03, 0.385], [-0.17, 1.03, 0.385], 0.023),
    tubing([0.17, 1.03, 0.385], [0.285, 1.03, 0.385], 0.023),
    new THREE.BoxGeometry(0.1, 0.024, 0.05).translate(-0.145, 0.34, -0.01),
    new THREE.BoxGeometry(0.1, 0.024, 0.05).translate(0.145, 0.52, -0.07),
  ]);
  batch(root, materials.lamp, [
    new THREE.BoxGeometry(0.059, 0.056, 0.065).translate(0, 0.932, 0.455),
  ]);
  const wheels = [wheel(rearAxle[2]), wheel(frontAxle[2])];
  root.add(...wheels);
  return {
    root,
    setFrameColor(color) {
      frameMesh.material = frameMaterials.get(color);
    },
    update(position, heading, traveled, roll = 0) {
      root.position.copy(position);
      root.rotation.set(0, heading, roll, "YXZ");
      for (const item of wheels) item.rotation.x += traveled / wheelRadius;
    },
  };
}

export function bikeClear(collision, x, z, heading, floor) {
  const dx = Math.sin(heading) * (wheelBase / 2);
  const dz = Math.cos(heading) * (wheelBase / 2);
  const bounds = { bottom: floor, top: floor + 1.15 };
  return [-1, 1].every((side) => {
    const px = x + dx * side;
    const pz = z + dz * side;
    return (
      Math.abs(collision.groundHeight(px, pz) - floor) <= 0.24 &&
      !collision.isBlocked(px, pz, 0.27, bounds)
    );
  });
}
