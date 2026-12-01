import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import * as THREE from "three";
import {
  dayTiles,
  atlasColumns,
  atlasRows,
  atlasTileSize,
} from "../src/architecture/facade-glazing.js";
import { getFacadeProfile } from "../src/architecture/facade-profiles.js";
import buildings from "../src/data/facade-profiles.json" with { type: "json" };
import { createCampusNightLighting } from "../src/night-lighting.js";
import { loadCampus } from "../src/world.js";

const context = new Proxy(
  {},
  {
    get(target, key) {
      return target[key] ?? (() => {});
    },
  },
);
const canvas = () => ({
  width: 0,
  height: 0,
  getContext: () => context,
  addEventListener() {},
  focus() {},
  setPointerCapture() {},
});
globalThis.document = { createElement: () => canvas() };
globalThis.window = new EventTarget();
globalThis.ProgressEvent = class ProgressEvent extends Event {
  constructor(type, init) {
    super(type);
    Object.assign(this, init);
  }
};
const NativeRequest = globalThis.Request;
globalThis.Request = class extends NativeRequest {
  constructor(url, options) {
    super(new URL(url, "http://campus.test"), options);
  }
};
globalThis.fetch = async (input) => {
  const path = new URL(
    typeof input === "string" ? input : input.url,
    "http://campus.test",
  ).pathname;
  return new Response(
    await readFile(new URL(`../public${path}`, import.meta.url)),
  );
};

const scene = new THREE.Scene();
const world = await loadCampus(scene);

const entries = [];
const styles = new Map();
for (const [file, report] of Object.entries(world.reports.contextFacades)) {
  for (const facade of report.frontages ?? []) {
    if (facade.type === "rowhouse") styles.set(facade.id, facade);
    for (const entry of facade.entries ?? [])
      entries.push({ file, type: facade.type, ...entry });
  }
}

test("modeled exterior detail stays near mapped buildings and uses a bounded mesh per tile", () => {
  let checked = 0;
  for (const [file, report] of Object.entries(world.reports.contextFacades)) {
    const root = world.root.getObjectByName(`facades-${file}`);
    const modeled = root.getObjectByName("Individual building exterior detail");
    if (!modeled) continue;
    const walls = world.root.getObjectByName(file).getObjectByName("wall");
    const bounds = new THREE.Box3()
      .setFromObject(walls, true)
      .expandByScalar(1.2);
    assert.ok(
      bounds.containsBox(new THREE.Box3().setFromObject(modeled, true)),
      `${file} projection escaped its building block`,
    );
    assert.equal(
      root.children.filter((c) => c.name === modeled.name).length,
      1,
    );
    const positions = modeled.geometry.getAttribute("position");
    assert.ok(
      positions.count > 24,
      `${file} has no substantive modeled detail`,
    );
    for (let i = 0; i < positions.count; i++) {
      assert.ok(
        Number.isFinite(positions.getX(i)) &&
          Number.isFinite(positions.getY(i)) &&
          Number.isFinite(positions.getZ(i)),
        `${file} has invalid geometry`,
      );
    }
    checked++;
  }
  assert.ok(
    checked >= 12,
    "Detail must cover surrounding blocks rather than only named townhouses",
  );
  assert.ok(
    styles.size >= 8,
    "Several mapped townhouse identities must be present",
  );
  const treatments = new Set(
    [...styles.values()].map((s) => `${s.cornice}/${s.doorColor}/${s.trim}`),
  );
  assert.ok(treatments.size >= 6, "Adjacent townhouse architecture must vary");
});

test("modeled entrances attach to real walls and have grounded, unblocked sidewalk approaches", () => {
  assert.ok(
    entries.length > 30,
    "Surrounding buildings should have modeled street entrances",
  );
  const direction = new THREE.Vector3();
  for (const {
    file,
    position,
    normal,
    rise,
    width,
    height,
    type,
    sidewalkDistance,
  } of entries) {
    const bottom = new THREE.Vector3(...position);
    direction.fromArray(normal);
    const walls = world.root.getObjectByName(file).getObjectByName("wall");
    const center = bottom.clone().add(new THREE.Vector3(0, height / 2, 0));
    const ray = new THREE.Raycaster(
      center.clone().addScaledVector(direction, 1.1),
      direction.clone().negate(),
      0,
      1.5,
    );
    assert.ok(
      ray.intersectObjects(
        [
          walls,
          world.root
            .getObjectByName(`facades-${file}`)
            .getObjectByName("Grounded townhouse foundations"),
        ].filter(Boolean),
      ).length,
      `${file} entry has no mapped wall behind it`,
    );
    const modeled = world.root
      .getObjectByName(`facades-${file}`)
      .getObjectByName("Individual building exterior detail");
    assert.ok(
      ray.intersectObject(modeled).length,
      `${file} entry has no modeled door at its reported location`,
    );
    const distances = [0.8, 1.2, 1.8, 2.5, 3.4];
    if (
      type === "rowhouse" &&
      rise <= 0.11 &&
      [4, 5].includes(sidewalkDistance)
    )
      distances.push(sidewalkDistance);
    const approach = distances.some((distance) => {
      const p = bottom.clone().addScaledVector(direction, distance);
      const ground = world.collision.sampleGround(p.x, p.z);
      return (
        ground &&
        /walk|paving/i.test(ground.name) &&
        Math.abs(bottom.y - rise - ground.y) < 0.2 &&
        !world.collision.isBlocked(p.x, p.z, 0.05)
      );
    });
    assert.ok(
      approach,
      `${file} entry at ${position} has no grounded open sidewalk approach`,
    );
    assert.ok(width > 0.6 && rise >= 0 && rise <= 0.65);
    if (rise > 0.17) {
      const stepRay = new THREE.Raycaster(
        bottom
          .clone()
          .addScaledVector(direction, 0.3)
          .add(new THREE.Vector3(0, 0.08, 0)),
        new THREE.Vector3(0, -1, 0),
        0,
        rise + 0.12,
      );
      const [step] = stepRay.intersectObject(modeled);
      assert.ok(
        step &&
          step.point.y > bottom.y - rise + 0.03 &&
          step.point.y <= bottom.y + 0.04,
        `${file} raised entry at ${position} has no solid step beneath its threshold`,
      );
    }
  }
});

test("visible stoops stop walking inside their solid steps", () => {
  let checked = 0;
  for (const report of Object.values(world.reports.contextFacades)) {
    for (const ring of report.stoopObstacles ?? []) {
      const [x, z] = ring.reduce(
        ([x, z], [px, pz]) => [x + px / ring.length, z + pz / ring.length],
        [0, 0],
      );
      assert.ok(
        world.collision.isBlocked(x, z, 0),
        "A visible step must not be passable",
      );
      const outerX = (ring[2][0] + ring[3][0]) / 2;
      const outerZ = (ring[2][1] + ring[3][1]) / 2;
      const hit = world.collision.sampleGround(outerX, outerZ);
      assert.match(
        hit?.name ?? "",
        /walk|paving/i,
        "Stoop outer edge must meet a real sidewalk",
      );
      checked++;
    }
  }
  assert.ok(checked > 5, "Expected low modeled townhouse stoops");
});

test("rendered street doors sit near real sidewalk height", () => {
  let inspected = 0;
  for (const [file, report] of Object.entries(world.reports.contextFacades)) {
    if (!report.entries) continue;
    const detail = world.root.getObjectByName(`facades-${file}`);
    let doors = 0;
    for (const name of [
      "Windows, entries and cornices",
      "Townhouse foundation openings",
      "NYU mapped windows and entries",
      "Restored NYU ground-story windows",
    ]) {
      const glazing = detail.getObjectByName(name);
      if (!glazing) continue;
      const { position, normal, uv } = glazing.geometry.attributes;
      const { width, height } = glazing.material.map.image;
      const left = new THREE.Vector3();
      const right = new THREE.Vector3();
      const front = new THREE.Vector3();
      const sample = new THREE.Vector3();
      for (let i = 0; i < position.count; i += 4) {
        // The atlas uses dedicated campus and arched door art. The commercial
        // slot also paints wider shop windows, so only count the narrow quads.
        const column = Math.floor((uv.getX(i) * width) / atlasTileSize);
        const row = Math.floor((uv.getY(i) * height) / atlasTileSize);
        const slot = (row * atlasColumns + column) % dayTiles;
        if (slot !== 7 && slot !== 8 && slot !== 15) continue;
        left.fromBufferAttribute(position, i);
        right.fromBufferAttribute(position, i + 1);
        if (slot === 7 && left.distanceTo(right) > 1.45) continue;
        const bottom = left.lerp(right, 0.5);
        front.fromBufferAttribute(normal, i);
        let nearSidewalk = false;
        const setback = entries.find(
          (e) =>
            e.file === file &&
            e.type === "rowhouse" &&
            e.rise <= 0.11 &&
            [4, 5].includes(e.sidewalkDistance) &&
            new THREE.Vector3(...e.position)
              .addScaledVector(new THREE.Vector3(...e.normal), 0.092)
              .distanceTo(bottom) < 0.02,
        );
        const distances = Array.from({ length: 14 }, (_, i) => (i + 1) * 0.25);
        if (setback) distances.push(setback.sidewalkDistance - 0.092);
        for (const distance of distances) {
          sample.copy(bottom).addScaledVector(front, distance);
          const hit = world.collision.sampleGround(sample.x, sample.z);
          if (
            hit &&
            /walk|paving/i.test(hit.name) &&
            Math.abs(bottom.y - hit.y) < 0.65
          ) {
            nearSidewalk = true;
            break;
          }
        }
        assert.ok(
          nearSidewalk,
          `${file} door at ${bottom.toArray()} is above its sidewalk`,
        );
        doors++;
      }
    }
    assert.equal(doors, report.entries, `${file} rendered door count`);
    inspected += doors;
  }
  assert.ok(inspected > 20, "Street frontages should still have visible doors");
});

test("eastern townhouse foundations meet actual paving and connect to source walls without changing footprint", () => {
  const inspected = new Set();
  for (const [file, report] of Object.entries(world.reports.contextFacades)) {
    if (!report.foundations?.length) continue;
    const detail = world.root.getObjectByName(`facades-${file}`);
    const foundation = detail.getObjectByName("Grounded townhouse foundations");
    const source = world.root.getObjectByName(file).getObjectByName("wall");
    const positions = foundation.geometry.getAttribute("position");
    assert.equal(positions.count, report.foundations.length * 6);
    for (const [i, record] of report.foundations.entries()) {
      const normal = new THREE.Vector3(...record.normal);
      const base = new THREE.Vector3(...record.groundedBase);
      const original = new THREE.Vector3(...record.sourceBase);
      assert.ok(record.height > 0.05 && record.height <= 1.6);
      assert.ok(
        Math.hypot(base.x - original.x, base.z - original.z) < 0.04,
        "Foundation changed a townhouse footprint",
      );
      const sidewalk = base
        .clone()
        .addScaledVector(normal, record.sidewalkDistance);
      const ground = world.collision.sampleGround(sidewalk.x, sidewalk.z);
      assert.match(ground?.name ?? "", /walk|paving/i);
      assert.ok(
        Math.abs(ground.y - base.y) < 0.03,
        `${record.id} foundation floats above its real sidewalk`,
      );
      // Inspect actual generated vertices, including each lower corner, rather than accepting the reported height.
      for (let j = 0; j < 6; j++) {
        const vertex = new THREE.Vector3().fromBufferAttribute(
          positions,
          i * 6 + j,
        );
        const nearest = Math.min(
          ...record.corners.map((p) =>
            vertex.distanceTo(
              new THREE.Vector3(...p).addScaledVector(normal, 0.032),
            ),
          ),
        );
        assert.ok(
          nearest < 0.003,
          `${record.id} foundation escaped its original wall plane or edges`,
        );
      }
      const ray = new THREE.Raycaster(
        original
          .clone()
          .add(new THREE.Vector3(0, 0.04, 0))
          .addScaledVector(normal, 0.25),
        normal.clone().negate(),
        0,
        0.4,
      );
      assert.ok(
        ray.intersectObject(source).length,
        `${record.id} foundation does not join the mapped source wall`,
      );
      ray.ray.origin
        .copy(base)
        .lerp(original, 0.5)
        .addScaledVector(normal, 0.25);
      assert.ok(
        ray.intersectObject(foundation).length,
        `${record.id} has no rendered wall between its old base and sidewalk`,
      );
      inspected.add(record.id);
    }
  }
  assert.ok(
    inspected.has("1066883") && inspected.has("1080107"),
    "1 and 3 Washington Square North must have grounded walls",
  );
});

test("every mapped NYU building has lit windows and none stay on overnight", () => {
  const unlit = new Map(
    buildings
      .filter((building) => building.campus)
      .map(({ bin, name }) => [bin, name]),
  );
  const staysOn = new Set();
  const center = new THREE.Vector3();
  const corner = new THREE.Vector3();
  const normal = new THREE.Vector3();
  for (const file of Object.keys(world.reports.contextFacades)) {
    const detail = world.root.getObjectByName(`facades-${file}`);
    const profileAt = getFacadeProfile(file);
    detail.traverseVisible((mesh) => {
      if (!mesh.material?.emissiveMap) return;
      const { position, normal: direction, uv } = mesh.geometry.attributes;
      for (let i = 0; i < position.count; i += 4) {
        const column = Math.floor(uv.getX(i) * atlasColumns);
        const row = Math.floor(uv.getY(i) * atlasRows);
        if (row * atlasColumns + column <= dayTiles) continue;
        center.fromBufferAttribute(position, i);
        corner.fromBufferAttribute(position, i + 2);
        normal.fromBufferAttribute(direction, i);
        center.lerp(corner, 0.5).addScaledVector(normal, -0.105);
        const profile = profileAt(center.x, center.y, center.z);
        if (!profile?.campus) continue;
        if (mesh.material.userData.campusBuildingLight)
          unlit.delete(profile.bin);
        else staysOn.add(profile.name);
      }
    });
  }
  assert.deepEqual([...unlit.values()], []);
  assert.deepEqual([...staysOn], []);
});

test("NYU building lights cut off while Bobst and street lights remain on", () => {
  function litMaterials(rootName) {
    const matches = new Set();
    world.root.getObjectByName(rootName).traverseVisible((mesh) => {
      for (const material of [mesh.material].flat())
        if (material?.userData.nightEmission) matches.add(material);
    });
    assert.ok(matches.size, `${rootName} has no visible night lighting`);
    return [...matches];
  }

  const campus = [
    "lipton-hall",
    "kimmel",
    "global",
    "silver",
    "elab",
    "courant-institute",
    "stern-school-of-business",
    "Tisch Hall courtyard entrance",
    "NYU mapped windows and entries",
  ].flatMap(litMaterials);
  const overnight = ["bobst-library", "Windows, entries and cornices"].flatMap(
    litMaterials,
  );

  const lighting = createCampusNightLighting(world, {
    root: new THREE.Group(),
    lampPools: [{ x: 0, z: 0, radius: 1 }],
  });
  const archLight = lighting.root.getObjectByName(
    "Washington Square Arch uplight",
  );
  const accent = lighting.root.getObjectByName("Architectural LED strip");
  lighting.setNight(true, true);
  for (const material of [...campus, ...overnight])
    assert.equal(material.emissiveIntensity, material.userData.nightEmission);
  assert.ok(archLight.intensity > 0);
  assert.ok(accent.parent.visible);

  // The game stays open at 10 p.m., while the night sky is still active.
  lighting.setNight(true, false);
  for (const material of campus) assert.equal(material.emissiveIntensity, 0);
  for (const material of overnight)
    assert.equal(material.emissiveIntensity, material.userData.nightEmission);
  assert.ok(archLight.intensity > 0);
  assert.equal(accent.parent.visible, false);

  for (const name of [
    "Stern ground-floor masonry",
    "Courant ground-floor masonry",
  ]) {
    const { material } = world.root.getObjectByName(name);
    assert.equal(material.emissive.getHex(), 0);
    assert.equal(material.emissiveIntensity, 0);
  }
  lighting.setNight(false, false);
  for (const material of [...campus, ...overnight])
    assert.equal(material.emissiveIntensity, 0);
  assert.equal(archLight.intensity, 0);
});
