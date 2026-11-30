import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import layout from "./data/street-dressing.json" with { type: "json" };
import { boxObstacle } from "./prop-obstacle.js";
import { createSidewalkDetails } from "./sidewalk-details.js";

const iron = "#354139";
const black = "#2d3531";
const oak = ["#78664a", "#8b7352", "#917755"];
const metal = "#717d79";

function randomAt(x, z) {
  let state = Math.abs(Math.round(x * 153067 + z * 37309)) >>> 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function tube(points, radius) {
  const curve = new THREE.CatmullRomCurve3(
    points.map((p) => new THREE.Vector3(...p)),
  );
  return new THREE.TubeGeometry(curve, points.length * 2, radius, 5, false);
}

function cylinder(bottom, top, height, sides = 10) {
  return new THREE.CylinderGeometry(top, bottom, height, sides);
}

function bench({ part, box }) {
  for (const x of [-0.82, 0.82]) {
    part(
      tube(
        [
          [0, 0.035, 0.27],
          [0, 0.14, 0.25],
          [0, 0.31, 0.17],
          [0, 0.44, 0.03],
          [0, 0.49, -0.24],
        ],
        0.036,
      ),
      iron,
      [x, 0, 0],
    );
    part(
      tube(
        [
          [0, 0.035, -0.28],
          [0, 0.29, -0.27],
          [0, 0.48, -0.31],
          [0, 0.89, -0.4],
        ],
        0.032,
      ),
      iron,
      [x, 0, 0],
    );
    part(
      tube(
        [
          [0, 0.46, 0.24],
          [0, 0.6, 0.23],
          [0, 0.65, 0.17],
          [0, 0.67, -0.19],
          [0, 0.73, -0.35],
        ],
        0.027,
      ),
      iron,
      [x, 0, 0],
    );
    for (const z of [-0.28, 0.27])
      box([0.105, 0.04, 0.13], [x, 0.025, z], black);
  }
  for (let row = 0; row < 5; row++)
    box([2.15, 0.045, 0.072], [0, 0.47, -0.24 + row * 0.095], oak[row % 3]);
  for (let row = 0; row < 4; row++)
    box(
      [2.15, 0.069, 0.042],
      [0, 0.625 + row * 0.088, -0.326 - row * 0.02],
      oak[(row + 1) % 3],
    );
}

function parkLamp({ part }) {
  part(cylinder(0.195, 0.15, 0.12), iron, [0, 0.06, 0]);
  part(cylinder(0.136, 0.104, 0.42, 12), iron, [0, 0.3, 0]);
  part(cylinder(0.083, 0.047, 2.49), black, [0, 1.76, 0]);
  for (const y of [0.53, 0.61, 2.96, 3.04])
    part(cylinder(0.086, 0.086, 0.045), iron, [0, y, 0]);
  part(cylinder(0.09, 0.18, 0.11), black, [0, 3.11, 0]);
  const globe = new THREE.SphereGeometry(0.215, 14, 8);
  globe.scale(0.9, 1.23, 0.9);
  part(globe, "#fff1ca", [0, 3.36, 0], "glass");
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2;
    const x = Math.cos(angle);
    const z = Math.sin(angle);
    part(
      tube(
        [
          [x * 0.14, 3.15, z * 0.14],
          [x * 0.197, 3.33, z * 0.197],
          [x * 0.155, 3.49, z * 0.155],
          [x * 0.06, 3.59, z * 0.06],
        ],
        0.011,
      ),
      iron,
    );
  }
  part(cylinder(0.095, 0.041, 0.075), iron, [0, 3.61, 0]);
}

function streetLamp({ part, box }) {
  part(cylinder(0.15, 0.105, 0.25), black, [0, 0.125, 0]);
  part(cylinder(0.085, 0.047, 4.8), metal, [0, 2.55, 0]);
  part(
    tube(
      [
        [0, 4.65, 0],
        [0, 5.02, 0.06],
        [0, 5.27, 0.4],
        [0, 5.28, 0.82],
      ],
      0.045,
    ),
    metal,
  );
  box([0.23, 0.115, 0.43], [0, 5.245, 0.93], black);
  const lens = new THREE.BoxGeometry(0.184, 0.027, 0.34);
  part(lens, "#fff0cc", [0, 5.175, 0.95], "glass");
}

function bin({ part }) {
  part(cylinder(0.27, 0.3, 0.77, 12), black, [0, 0.4, 0]);
  for (let i = 0; i < 15; i++) {
    const a = (i / 15) * Math.PI * 2;
    part(
      new THREE.BoxGeometry(0.038, 0.69, 0.047),
      i % 3 ? iron : "#4b5548",
      [Math.cos(a) * 0.286, 0.41, Math.sin(a) * 0.286],
      "solid",
      -a,
    );
  }
  for (const y of [0.08, 0.73])
    part(cylinder(0.313, 0.313, 0.05, 16), iron, [0, y, 0]);
  const ring = new THREE.TorusGeometry(0.244, 0.046, 6, 20);
  ring.rotateX(-Math.PI / 2);
  part(ring, "#687060", [0, 0.797, 0]);
  part(cylinder(0.212, 0.212, 0.012, 16), "#141b16", [0, 0.756, 0]);
}

function rail({ part, box }) {
  for (const y of [0.24, 0.58]) box([6.8, 0.027, 0.032], [0, y, 0], iron);
  for (let i = 0; i <= 17; i++) {
    const x = -3.4 + i * 0.4;
    const post = i === 0 || i === 17 || i === 8;
    const h = post ? 0.76 : 0.66;
    box([post ? 0.045 : 0.02, h, post ? 0.045 : 0.022], [x, h / 2, 0], iron);
    part(cylinder(post ? 0.04 : 0.016, 0.002, 0.08, 5), black, [
      x,
      h + 0.035,
      0,
    ]);
  }
}

function rack({ part, box }) {
  for (const x of [-0.74, 0.0, 0.74]) {
    part(
      tube(
        [
          [0, 0.055, -0.31],
          [0, 0.66, -0.31],
          [0, 0.91, -0.17],
          [0, 0.91, 0.17],
          [0, 0.66, 0.31],
          [0, 0.055, 0.31],
        ],
        0.048,
      ),
      metal,
      [x, 0, 0],
    );
    for (const z of [-0.32, 0.32])
      box([0.117, 0.032, 0.16], [x, 0.022, z], black);
  }
}

function grassBlade(height, thickness, bend) {
  const geometry = new THREE.BufferGeometry();
  const v = [
    -thickness,
    0,
    0,
    thickness,
    0,
    0,
    -thickness * 0.67,
    height * 0.55,
    bend * 0.29,
    thickness * 0.67,
    height * 0.55,
    bend * 0.29,
    0,
    height,
    bend,
  ];
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
  geometry.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]);
  geometry.computeVertexNormals();
  return geometry;
}

function planting({ part, rand }, scale = 1, flowers = true) {
  const leaves = ["#617244", "#798653", "#889461", "#506244"];
  const bloom = ["#9d6876", "#d1a65a", "#b18bb5", "#f4dfae"];
  const flowerColor = bloom[Math.floor(rand() * bloom.length)];
  for (let tuft = 0; tuft < 12; tuft++) {
    const a = rand() * 2 * Math.PI;
    const r = Math.sqrt(rand()) * 1.1 * scale;
    const cx = Math.sin(a) * r;
    const cz = Math.cos(a) * r;
    for (let i = 0; i < 6; i++) {
      const h = (0.18 + rand() * 0.3) * scale;
      const blade = grassBlade(h, (0.025 + rand() * 0.037) * scale, h * 0.45);
      part(
        blade,
        leaves[Math.floor(rand() * leaves.length)],
        [cx + (rand() - 0.5) * 0.11, 0.025, cz + (rand() - 0.5) * 0.11],
        "leaves",
        rand() * Math.PI * 2,
      );
    }
    if (flowers && tuft % 2 === 0) {
      for (let k = 0; k < 3; k++) {
        const h = (0.33 + rand() * 0.27) * scale;
        const x = cx + (rand() - 0.5) * 0.23;
        const z = cz + (rand() - 0.5) * 0.23;
        part(cylinder(0.011, 0.008, h, 4), leaves[1], [x, h / 2, z]);
        const cap = new THREE.IcosahedronGeometry(0.054, 0);
        cap.scale(1.25, 0.65, 1.25);
        part(cap, flowerColor, [x, h, z], "leaves");
      }
    }
  }
}

function treeBed(plot) {
  const { box, part, rand } = plot;
  box([1.37, 0.036, 1.46], [0, 0.016, 0], "#78644e");
  for (const x of [-0.69, 0.69]) box([0.067, 0.1, 1.51], [x, 0.043, 0], iron);
  for (const z of [-0.73, 0.73]) box([1.4, 0.1, 0.067], [0, 0.043, z], iron);
  part(cylinder(0.105, 0.057, 3.1, 8), "#72604a", [0, 1.6, 0]);
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2 + 0.35;
    const x = Math.cos(angle);
    const z = Math.sin(angle);
    part(
      tube(
        [
          [0, 1.89, 0],
          [x * 0.28, 2.51, z * 0.28],
          [x * 0.7, 3.18, z * 0.7],
        ],
        0.037,
      ),
      "#72604a",
    );
    const colors = ["#698449", "#78924e", "#586f3f", "#909750", "#687d46"];
    const width = 0.85 + rand() * 0.32;
    part(
      new THREE.BoxGeometry(width, 0.65, width * 0.88),
      colors[i],
      [x * 0.73, 3.18 + rand() * 0.22, z * 0.73],
      "leaves",
    );
  }
  part(
    new THREE.BoxGeometry(0.91, 0.7, 0.98),
    "#7e9550",
    [0.11, 3.68, -0.12],
    "leaves",
  );
  planting(plot, 0.49, false);
}

function sign({ part, box, inscription }, label) {
  part(cylinder(0.065, 0.052, 3.45, 9), metal, [0, 1.725, 0]);
  box([1.56, 0.249, 0.043], [0.53, 3.23, 0.029], "#35634c");
  inscription(label, [0.53, 3.23, 0.052]);
}

const features = {
  benches: bench,
  parkLamps: parkLamp,
  bins: bin,
  plantings: planting,
  rails: rail,
  streetLamps: streetLamp,
  racks: rack,
  treeBeds: treeBed,
  signs: sign,
};

/** Add original street furnishings along verified edges of the saved campus. */
export function createStreetDressing(world, sampleGround, scenePoints = []) {
  const root = new THREE.Group();
  root.name = "Washington Square street details";
  const batches = { solid: [], leaves: [], glass: [], lettering: [] };
  const lampPools = [];
  const obstacles = [];
  const blockAt = [
    ...world.landmarks.map(({ spawn }) => spawn),
    ...scenePoints.flatMap(({ position, spawn }) => [
      position,
      spawn ?? [position[0] + 2.5, position[1], position[2] + 2.5],
    ]),
  ];
  const count = {};
  let atlas;
  let signIndex = 0;
  const signCount = layout.signs.length;
  function getAtlas() {
    if (atlas) return atlas;
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = Math.max(64, signCount * 64);
    const ctx = canvas.getContext("2d");
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.flipY = true;
    atlas = { ctx, canvas, texture };
    return atlas;
  }
  for (const [key, build] of Object.entries(features)) {
    count[key] = 0;
    // Lawn fences now follow the mapped paving edges in park-fences.js.
    if (key === "rails") continue;
    for (const [x, z, yaw, expectedGround, label] of layout[key]) {
      const surface = sampleGround(x, z);
      const name = surface?.name?.toLowerCase().replaceAll("_", " ");
      if (
        !surface ||
        name !== expectedGround ||
        world.collision.isBlocked(x, z, 0.4) ||
        blockAt.some(([px, , pz]) => Math.hypot(x - px, z - pz) < 3.2)
      )
        continue;
      const y = surface.y;
      const rootTransform = new THREE.Matrix4()
        .makeRotationY(yaw)
        .setPosition(x, y, z);
      function part(
        geo,
        color,
        position = [0, 0, 0],
        type = "solid",
        angle = 0,
      ) {
        if (!geo.index)
          geo.setIndex(
            Array.from({ length: geo.attributes.position.count }, (_, i) => i),
          );
        if (type === "glass") {
          const lens = new THREE.Vector3(...position).applyMatrix4(
            rootTransform,
          );
          lampPools.push({
            x: lens.x,
            z: lens.z,
            radius: key === "parkLamps" ? 4.4 : 5.8,
          });
        }
        geo.rotateY(angle).translate(...position);
        const treeCrown = key === "treeBeds" && geo.type === "BoxGeometry";
        if (
          key !== "plantings" &&
          (type === "solid" || type === "glass" || treeCrown)
        ) {
          geo.computeBoundingBox();
          obstacles.push(
            boxObstacle(geo.boundingBox, rootTransform, {
              source: `Street dressing: ${key}`,
            }),
          );
        }
        geo.applyMatrix4(rootTransform);
        if (type !== "lettering") {
          geo.deleteAttribute("uv");
          const tint = new THREE.Color(color);
          const rgb = new Float32Array(geo.attributes.position.count * 3);
          for (let i = 0; i < rgb.length; i += 3) tint.toArray(rgb, i);
          geo.setAttribute("color", new THREE.BufferAttribute(rgb, 3));
        }
        batches[type].push(geo);
      }
      function inscription(text, position) {
        const { ctx, canvas } = getAtlas();
        const top = signIndex * 64;
        ctx.fillStyle = "#35634c";
        ctx.fillRect(0, top, canvas.width, 64);
        ctx.fillStyle = "#f8f7e8";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = "bold 36px sans-serif";
        ctx.fillText(text, canvas.width / 2, top + 33, canvas.width - 20);
        const face = new THREE.PlaneGeometry(1.46, 0.218);
        const uv = face.attributes.uv;
        for (let i = 0; i < uv.count; i++)
          uv.setY(i, 1 - (top + (uv.getY(i) > 0.5 ? 3 : 61)) / canvas.height);
        const reverse = face.clone().rotateY(Math.PI);
        part(face, null, position, "lettering");
        part(reverse, null, [position[0], position[1], 0.005], "lettering");
        signIndex++;
      }
      const plot = {
        part,
        box: (size, p, color) => part(new THREE.BoxGeometry(...size), color, p),
        rand: randomAt(x, z),
        inscription,
      };
      if (key === "signs") build(plot, label);
      else build(plot);

      count[key]++;
    }
  }

  const materials = {
    solid: new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.84,
    }),
    leaves: new THREE.MeshStandardMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      roughness: 1,
    }),
    glass: new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.56,
      emissive: "#ffcc76",
      emissiveIntensity: 0,
      userData: { nightEmission: 1.8 },
    }),
  };
  if (atlas)
    materials.lettering = new THREE.MeshStandardMaterial({
      map: atlas.texture,
      roughness: 0.9,
    });
  for (const [key, geometries] of Object.entries(batches)) {
    if (!geometries.length) continue;
    const mesh = new THREE.Mesh(mergeGeometries(geometries), materials[key]);
    mesh.name = "Street dressing " + key;
    mesh.receiveShadow = true;
    mesh.castShadow = key === "solid";
    root.add(mesh);
    for (const geo of geometries) geo.dispose();
  }
  const sidewalk = createSidewalkDetails(
    world,
    sampleGround,
    obstacles,
    blockAt,
  );
  root.add(sidewalk.root);
  obstacles.push(...sidewalk.obstacles);
  lampPools.push(...sidewalk.lampPools);
  root.userData.count = { ...count, sidewalk: sidewalk.counts };
  root.userData.sidewalkFixtures = sidewalk.fixtures;
  return { root, obstacles, lampPools };
}
