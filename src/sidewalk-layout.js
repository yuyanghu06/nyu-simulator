import { CAMPUS_BOUNDS } from "./world.js";
import crossings from "./data/crossings.json" with { type: "json" };
import layout from "./data/street-dressing.json" with { type: "json" };
import map from "./data/map.json" with { type: "json" };

const axis = [0.839, 0.544];
const directions = [
  [axis[0], axis[1]],
  [-axis[0], -axis[1]],
  [-axis[1], axis[0]],
  [axis[1], -axis[0]],
];
const walk = (hit) => hit?.name === "Mapped_walk_surface";
const road = (hit) => /road|crossing|curb/i.test(hit?.name ?? "");

function segmentDistance(x, z, [ax, az], [bx, bz]) {
  const dx = bx - ax,
    dz = bz - az;
  const t = Math.max(
    0,
    Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)),
  );
  return Math.hypot(x - ax - t * dx, z - az - t * dz);
}

function oldCenters(obstacles) {
  return obstacles.map((shape) => {
    const ring = shape.polygon ?? shape;
    const x = ring.reduce((s, p) => s + p[0] / ring.length, 0);
    const z = ring.reduce((s, p) => s + p[1] / ring.length, 0);
    return {
      x,
      z,
      r: Math.max(...ring.map((p) => Math.hypot(p[0] - x, p[1] - z))),
    };
  });
}

/** Find curb edges from actual saved paving, with a clear walking strip beside them. */
export function chooseSidewalkFixtures(
  world,
  sampleGround,
  obstacles,
  reserved,
) {
  const candidates = [];
  const blocked = (x, z, r = 0.4, y = 0.16) =>
    world.collision.isBlocked(x, z, r, { bottom: y + 0.03, top: y + 1.8 });
  const keepClear = reserved.map(([x, , z]) => [x, z, 3.2]);
  for (const report of Object.values(world.reports.contextFacades))
    for (const facade of report.frontages ?? [])
      for (const e of facade.entries ?? []) {
        const distance = e.sidewalkDistance ?? 1;
        keepClear.push([
          e.position[0] + e.normal[0] * distance,
          e.position[2] + e.normal[2] * distance,
          1.5,
        ]);
      }
  const existing = oldCenters(obstacles);
  for (let x = CAMPUS_BOUNDS.minX + 6; x < CAMPUS_BOUNDS.maxX - 6; x += 8)
    for (let z = CAMPUS_BOUNDS.minZ + 6; z < CAMPUS_BOUNDS.maxZ - 6; z += 8) {
      const hit = sampleGround(x, z);
      if (!walk(hit)) continue;
      for (const [nx, nz] of directions) {
        let reach = [0.8, 1.6, 2.4, 3.2].find((d) =>
          road(sampleGround(x + nx * d, z + nz * d)),
        );
        if (!reach) continue;
        let lo = 0,
          hi = reach;
        for (let i = 0; i < 5; i++) {
          const mid = (lo + hi) / 2;
          if (walk(sampleGround(x + nx * mid, z + nz * mid))) lo = mid;
          else hi = mid;
        }
        const px = x + nx * (lo - 0.45),
          pz = z + nz * (lo - 0.45);
        const ground = sampleGround(px, pz);
        if (
          !walk(ground) ||
          Math.abs(ground.y - hit.y) > 0.08 ||
          blocked(px, pz, 0.7, ground.y)
        )
          continue;
        if (keepClear.some(([qx, qz, r]) => Math.hypot(px - qx, pz - qz) < r))
          continue;
        if (existing.some((p) => Math.hypot(px - p.x, pz - p.z) < p.r + 1))
          continue;
        if (
          crossings.some((line) =>
            line
              .slice(1)
              .some((p, i) => segmentDistance(px, pz, line[i], p) < 3.7),
          )
        )
          continue;
        const yaw = Math.atan2(-nx, -nz);
        const across = [Math.cos(yaw), -Math.sin(yaw)];
        const footprint = [
          [-0.61, -0.35],
          [0.61, -0.35],
          [0.61, 0.35],
          [-0.61, 0.35],
        ].map(([u, v]) => [
          px + across[0] * u - nx * v,
          pz + across[1] * u - nz * v,
        ]);
        if (
          footprint.some(([qx, qz]) => {
            const h = sampleGround(qx, qz);
            return (
              !walk(h) ||
              Math.abs(h.y - ground.y) > 0.07 ||
              blocked(qx, qz, 0.03, ground.y)
            );
          })
        )
          continue;
        const passage = [-0.8, 0, 0.8].map((t) => [
          px - nx * 1.0 + across[0] * t,
          pz - nz * 1.0 + across[1] * t,
        ]);
        if (
          passage.some(([qx, qz]) => {
            const h = sampleGround(qx, qz);
            return (
              !walk(h) ||
              Math.abs(h.y - ground.y) > 0.07 ||
              blocked(qx, qz, 0.45, ground.y)
            );
          })
        )
          continue;
        const seed =
          (Math.imul(Math.round(px * 10), 73856093) ^
            Math.imul(Math.round(pz * 10), 19349663)) >>>
          0;
        candidates.push({
          position: [px, ground.y, pz],
          yaw,
          footprint,
          passage,
          seed,
        });
        break;
      }
    }
  function priority(item) {
    const [x, , z] = item.position;
    const parkDistance = Math.min(
      ...map.parkOutline
        .slice(1)
        .map((p, i) => segmentDistance(x, z, map.parkOutline[i], p)),
    );
    const destinationDistance = Math.min(
      ...world.landmarks.map((p) => Math.hypot(x - p.spawn[0], z - p.spawn[2])),
    );
    return (
      Math.min(parkDistance, destinationDistance) * 1.5 +
      (item.seed % 1000) / 25
    );
  }
  candidates.sort((a, b) => priority(a) - priority(b));
  const selected = [];
  const cycle = [
    "lamp",
    "mailbox",
    "lamp",
    "utility",
    "lamp",
    "notice",
    "lamp",
    "hydrant",
  ];
  const counts = {};
  for (const candidate of candidates) {
    const [x, , z] = candidate.position;
    if (
      selected.some(
        (p) => Math.hypot(x - p.position[0], z - p.position[2]) < 9.5,
      )
    )
      continue;
    const kind = cycle[selected.length % cycle.length];
    if (
      kind === "lamp" &&
      layout.streetLamps.some(([px, pz]) => Math.hypot(x - px, z - pz) < 9)
    )
      continue;
    selected.push({ ...candidate, kind });
    counts[kind] = (counts[kind] ?? 0) + 1;
    if (selected.length >= 112) break;
  }
  return { selected, counts };
}
