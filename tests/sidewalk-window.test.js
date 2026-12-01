import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import * as THREE from "three";
import { loadCampus } from "../src/world.js";
import { createStreetScenes } from "../src/street-scenes.js";
import { createStreetDressing } from "../src/street-dressing.js";
import { createCampusNightLighting } from "../src/night-lighting.js";
import {
  dayTiles,
  atlasColumns,
  atlasTileSize,
} from "../src/architecture/facade-glazing.js";
import { collectWallPanels } from "../src/architecture/wall-panels.js";
import { minimumBaseGap } from "../src/architecture/mapped-wall-foundations.js";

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
const stories = createStreetScenes(scene, world.collision);
const dressing = createStreetDressing(
  world,
  world.collision.sampleGround,
  stories.points,
);
scene.add(dressing.root);
world.collision.addObstacles(dressing.obstacles);
scene.updateMatrixWorld(true);

const baseNames = [
  "Completed brick building bases",
  "Completed stone building bases",
];

function sourceAndBases(file) {
  const details = world.root.getObjectByName(`facades-${file}`);
  return [
    world.root.getObjectByName(file).getObjectByName("wall"),
    ...baseNames.map((name) => details.getObjectByName(name)),
  ].filter(Boolean);
}

test("new base walls join real source floors and verified paving across the map", () => {
  let grounded = 0;
  let lots = 0;
  let red = false;
  for (const [file, report] of Object.entries(world.reports.contextFacades)) {
    const repairs = report.sourceBaseRepairs ?? [];
    if (!repairs.length) continue;
    const tile = world.root.getObjectByName(file);
    const sourceWall = tile.getObjectByName("wall");
    const floor = tile.getObjectByName("ground");
    const bases = sourceAndBases(file).filter((mesh) => mesh !== sourceWall);
    assert.ok(
      bases.length && floor,
      `${file} repair has no actual source floor or base geometry`,
    );
    for (const repair of repairs) {
      const base = new THREE.Vector3(...repair.base);
      const normal = new THREE.Vector3(...repair.normal);
      const axis = new THREE.Vector3(normal.z, 0, -normal.x).normalize();
      const original = base.clone().add(new THREE.Vector3(0, repair.drop, 0));
      assert.ok(repair.drop >= minimumBaseGap && repair.drop <= 6.5);
      for (const fraction of [-0.4, 0, 0.4]) {
        const source = original
          .clone()
          .addScaledVector(axis, repair.width * fraction);
        const floorRay = new THREE.Raycaster(
          source
            .clone()
            .addScaledVector(normal, -0.015)
            .add(new THREE.Vector3(0, 0.08, 0)),
          new THREE.Vector3(0, -1, 0),
          0,
          0.16,
        );
        const floorHits = floorRay.intersectObject(floor);
        assert.ok(
          floorHits.some((hit) => Math.abs(hit.point.y - source.y) < 0.04),
          `${file} repair extended a roof tier instead of a source ground edge`,
        );
        const ray = new THREE.Raycaster(
          source
            .clone()
            .addScaledVector(normal, 0.4)
            .add(new THREE.Vector3(0, 0.04, 0)),
          normal.clone().negate(),
          0,
          0.6,
        );
        assert.ok(
          ray.intersectObject(sourceWall).length,
          `${file} new base does not join its original wall`,
        );
        ray.ray.origin
          .copy(base)
          .addScaledVector(axis, repair.width * fraction)
          .add(new THREE.Vector3(0, repair.drop * 0.5, 0))
          .addScaledVector(normal, 0.4);
        assert.ok(
          ray.intersectObjects(bases).length,
          `${file} still has an open gap beneath the source wall`,
        );
        ray.ray.origin.y = base.y + 0.04;
        assert.ok(
          ray.intersectObjects(bases).length,
          `${file} base does not reach its reported ground height`,
        );
      }
      if (repair.sidewalkDistance !== undefined) {
        const p = base.clone().addScaledVector(normal, repair.sidewalkDistance);
        const hit = world.collision.sampleGround(p.x, p.z);
        assert.match(hit?.name ?? "", /walk|paving|curb/i);
        assert.ok(
          Math.abs(hit.y - base.y) < 0.03,
          `${file} base is floating above nearby paving`,
        );
        grounded++;
      } else {
        assert.ok(
          Math.abs(base.y + 0.13) < 0.001,
          `${file} lot wall misses the shared visible floor`,
        );
        lots++;
      }
      if (Math.hypot(base.x - 208.95, base.z - 212.82) < 0.3) {
        red = true;
        assert.ok(
          base.y < 0.25 && repair.drop > 4.4,
          "Reported red building must reach the street below its old floating base",
        );
      }
    }
  }
  assert.ok(red, "The exact reported floating red building must be repaired");
  assert.ok(
    grounded > 15 && lots > 15,
    "Audit must cover street sides and source building backs",
  );
});

test("beveled windows have depth and remain fitted to actual wall polygons", () => {
  let inspectedTiles = 0;
  let restored = 0;
  for (const [file, report] of Object.entries(world.reports.contextFacades)) {
    const detail = world.root.getObjectByName(`facades-${file}`);
    const mesh = detail.getObjectByName(
      "Beveled apartment, tower and campus windows",
    );
    assert.ok(
      mesh && report.windowRelief > 0,
      `${file} lacks richer modeled windows`,
    );
    const supports = sourceAndBases(file);
    const panels = collectWallPanels(world.root.getObjectByName(file));
    const positions = mesh.geometry.getAttribute("position");
    const indices = mesh.geometry.index;
    // Sample triangles across each tile. Their corners must lie near the same real wall plane,
    // inside that wall's side edges, with visible projection rather than flat painted trim.
    let projected = false;
    for (const fraction of [0.12, 0.33, 0.57, 0.82]) {
      const start = 3 * Math.floor((indices.count / 3 - 1) * fraction);
      const points = [0, 1, 2].map((j) =>
        new THREE.Vector3().fromBufferAttribute(
          positions,
          indices.getX(start + j),
        ),
      );
      const center = points
        .reduce((a, p) => a.add(p), new THREE.Vector3())
        .divideScalar(3);
      const panel = panels.find((p) => {
        const depth = p.normal.dot(center.clone().sub(p.origin));
        const local = center
          .clone()
          .addScaledVector(p.normal, -depth)
          .sub(p.origin);
        const u = p.axis.dot(local),
          y = p.up.dot(local);
        return (
          depth >= 0.02 &&
          depth <= 0.31 &&
          u >= p.minU - 0.02 &&
          u <= p.maxU + 0.02 &&
          y <= p.maxY + 0.02 &&
          (p.contains(u, y) || (y < p.minY && report.sourceBaseRepairs?.length))
        );
      });
      assert.ok(panel, `${file} window trim has no matching wall plane`);
      const depths = points.map((p) =>
        panel.normal.dot(p.clone().sub(panel.origin)),
      );
      if (Math.max(...depths) - Math.min(...depths) > 0.08) projected = true;
      const ray = new THREE.Raycaster(
        center.clone().addScaledVector(panel.normal, 0.4),
        panel.normal.clone().negate(),
        0,
        0.8,
      );
      assert.ok(
        ray.intersectObjects(supports).length,
        `${file} window detail has no real wall behind it`,
      );
    }
    assert.ok(projected, `${file} window trim remains flat`);
    for (const name of [
      "Restored ground-story windows",
      "Restored NYU ground-story windows",
    ]) {
      const lower = detail.getObjectByName(name);
      if (!lower) continue;
      const p = lower.geometry.getAttribute("position"),
        n = lower.geometry.getAttribute("normal");
      for (let i = 0; i < p.count; i += 4) {
        const center = new THREE.Vector3()
          .fromBufferAttribute(p, i)
          .lerp(new THREE.Vector3().fromBufferAttribute(p, i + 2), 0.5);
        const normal = new THREE.Vector3().fromBufferAttribute(n, i);
        const ray = new THREE.Raycaster(
          center.clone().addScaledVector(normal, 0.3),
          normal.negate(),
          0,
          0.5,
        );
        assert.ok(
          ray.intersectObjects(supports).length,
          `${file} restored lower window has no actual masonry behind it`,
        );
        restored++;
      }
    }
    inspectedTiles++;
  }
  assert.equal(inspectedTiles, 16);
  assert.ok(
    restored > 100,
    "Floating source blocks should gain a visible street story rather than a blank patch",
  );
});

test("mapped foundations reach the sidewalk beneath narrow and clipped wall sections", () => {
  const sites = [
    ["tile-0_-1.glb", 73.97, -174.48, 0.88, 0.48, 0.18],
    ["tile-1_0.glb", 325.04, 114.46, -0.53, 0.85, 0.18],
    ["tile-1_0.glb", 327.36, 40.5, -0.85, -0.53, 0.16],
    ["tile-1_1.glb", 329.02, 302.06, -0.54, 0.84, 0.18],
    ["tile-1_1.glb", 212.22, 363.21, -0.84, -0.55, 0.18],
    ["tile-1_-2.glb", 202.84, -189.13, -0.48, 0.88, 0.18],
  ];
  for (const [tile, x, z, nx, nz, grade] of sites) {
    const outward = new THREE.Vector3(nx, 0, nz).normalize();
    const origin = new THREE.Vector3(x, grade + 0.1, z);
    origin.addScaledVector(outward, 0.55);
    const ray = new THREE.Raycaster(origin, outward.negate(), 0, 0.78);
    assert.ok(
      ray.intersectObjects(sourceAndBases(tile)).length,
      `${tile} has an open base at (${x}, ${z})`,
    );
  }
  // The retained triangles of these two panels also extend visibly past
  // the playable boundary. Their bases must follow the remaining source wall.
  for (const [tile, x, z, nx, nz] of [
    ["tile-1_0.glb", 330.775, 118.069, -0.53, 0.85],
    ["tile-1_1.glb", 332.798, 304.49, -0.54, 0.84],
  ]) {
    const outward = new THREE.Vector3(nx, 0, nz).normalize();
    const origin = new THREE.Vector3(x, 0, z).addScaledVector(outward, 0.55);
    const ray = new THREE.Raycaster(origin, outward.negate(), 0, 0.78);
    assert.ok(
      ray.intersectObjects(sourceAndBases(tile)).length,
      `${tile} visible edge overhangs the shared ground at (${x}, ${z})`,
    );
  }
});

test("new sidewalk fixtures touch paving and leave a full walking strip open", () => {
  const fixtures = dressing.root.userData.sidewalkFixtures;
  assert.ok(
    fixtures?.length >= 60,
    "Sidewalk detail must cover several blocks",
  );
  const solid = dressing.root.getObjectByName("Sidewalk fixtures solid");
  const positions = solid.geometry.getAttribute("position");
  const kinds = new Set();
  for (const fixture of fixtures) {
    const [x, y, z] = fixture.position;
    kinds.add(fixture.kind);
    for (const [px, pz] of [[x, z], ...fixture.footprint]) {
      const ground = world.collision.sampleGround(px, pz);
      assert.match(
        ground?.name ?? "",
        /walk/i,
        `${fixture.kind} is not on the actual sidewalk`,
      );
      assert.ok(
        Math.abs(ground.y - y) < 0.08,
        `${fixture.kind} is floating or buried`,
      );
    }
    let touches = false;
    for (let i = 0; i < positions.count; i++) {
      if (
        positions.getY(i) >= y - 0.015 &&
        positions.getY(i) <= y + 0.08 &&
        Math.hypot(positions.getX(i) - x, positions.getZ(i) - z) < 0.45
      ) {
        touches = true;
        break;
      }
    }
    assert.ok(
      touches,
      `${fixture.kind} has no rendered feet touching its paving`,
    );
    assert.ok(
      world.collision.isBlocked(x, z, 0.08, { bottom: y + 0.03, top: y + 1.8 }),
      `${fixture.kind} can be walked through`,
    );
    // Interpolate a continuous route between the recorded endpoints at real player width.
    const [a, , b] = fixture.passage;
    for (let step = 0; step <= 8; step++) {
      const t = step / 8,
        px = a[0] + (b[0] - a[0]) * t,
        pz = a[1] + (b[1] - a[1]) * t;
      const hit = world.collision.sampleGround(px, pz);
      assert.match(hit?.name ?? "", /walk/i);
      assert.ok(
        !world.collision.isBlocked(px, pz, 0.45, {
          bottom: hit.y + 0.03,
          top: hit.y + 1.8,
        }),
        `${fixture.kind} leaves no body-width passage`,
      );
    }
  }
  for (const kind of ["lamp", "mailbox", "utility", "notice", "hydrant"])
    assert.ok(kinds.has(kind), `${kind} missing`);
});

test("posters, labels and graffiti are on the actual visible fixture faces", () => {
  const root = dressing.root.getObjectByName(
    "Curbside lamps and neighborhood objects",
  );
  assert.equal(
    root.children.length,
    3,
    "Extra objects should share a small number of meshes",
  );
  const art = root.getObjectByName("Sidewalk fixtures art");
  const solid = root.getObjectByName("Sidewalk fixtures solid");
  let checked = 0;
  const tiles = new Set();
  for (const fixture of root.userData.sidewalkFixtures) {
    for (const face of fixture.art) {
      tiles.add(face.tile);
      if (face.wrap) continue;
      const n = new THREE.Vector3(...face.normal);
      const center = new THREE.Vector3(...face.position);
      const ray = new THREE.Raycaster(
        center.clone().addScaledVector(n, 0.3),
        n.clone().negate(),
        0,
        0.6,
      );
      assert.ok(
        ray.intersectObject(art).length,
        `${fixture.kind} printed face is missing or backwards`,
      );
      assert.ok(
        ray.intersectObject(solid).length,
        `${fixture.kind} art floats away from its object`,
      );
      checked++;
    }
  }
  assert.ok(
    checked > 100 && tiles.size >= 10,
    "Visible street print should include different flyers, labels and tags",
  );
});

test("new glass keeps its daytime art while occupied panes glow at night", () => {
  const material = world.root.getObjectByName(
    "Windows, entries and cornices",
  ).material;
  const image = material.map.image;
  const emission = material.emissiveMap.image;
  assert.ok(
    image.width <= 2048 && image.height <= 2048,
    "Window atlas must stay compact",
  );
  const address = (tile, x, y) =>
    ((Math.floor(tile / atlasColumns) * atlasTileSize + y) * image.width +
      (tile % atlasColumns) * atlasTileSize +
      x) *
    4;
  for (const tile of [32, 40, 48]) {
    const day = address(tile, 21, 45),
      night = address(tile + dayTiles, 21, 45);
    assert.deepEqual(
      [...image.data.slice(day, day + 4)],
      [...image.data.slice(night, night + 4)],
      "Lighting must not replace the drawn glass",
    );
    assert.equal(
      emission.data[day] + emission.data[day + 1] + emission.data[day + 2],
      0,
      "Unoccupied pane must stay dark",
    );
    assert.ok(
      emission.data[night] > emission.data[night + 2] &&
        emission.data[night] > 100,
      "Occupied glass should emit warm light",
    );
    const frame = address(tile + dayTiles, 1, 1);
    assert.equal(
      emission.data[frame] +
        emission.data[frame + 1] +
        emission.data[frame + 2],
      0,
      "Window frames must not glow like glass",
    );
  }
  const lighting = createCampusNightLighting(world, dressing);
  lighting.setNight(true);
  assert.ok(material.emissiveIntensity > 0);
  const lamp = dressing.root.getObjectByName(
    "Sidewalk fixtures light",
  ).material;
  assert.ok(
    lamp.emissiveIntensity > 0,
    "New lamp heads must switch on at sunset",
  );
  lighting.setNight(false);
  assert.equal(material.emissiveIntensity, 0);
  assert.equal(lamp.emissiveIntensity, 0);
});
