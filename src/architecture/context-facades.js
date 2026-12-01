import * as THREE from "three";
import { collectWallPanels, facadePoint } from "./wall-panels.js";
import { masonryMaterial } from "./facade-materials.js";
import { glazingMaterial } from "./facade-glazing.js";
import {
  geometryBatch,
  addMesh,
  cladPanel,
  quad,
  fits,
  awayFromBounds,
} from "./facade-geometry.js";
import { neighborhoodStyle } from "../data/neighborhood-profiles.js";
import { createNeighborhoodDetail } from "./neighborhood-detail.js";
import { fitCampusContext } from "./campus-context.js";
import { groundTownhouseWall } from "./townhouse-foundations.js";
import {
  makeSourceFloorCheck,
  groundMappedWall,
} from "./mapped-wall-foundations.js";
import { createWindowRelief } from "./window-relief.js";
import { addLowerWindows } from "./base-infill-windows.js";
import { windowTile } from "./window-art.js";

const trimLight = new THREE.Color("#e6dac7");
let materials;

function facadeMaterials() {
  const detail = glazingMaterial();
  const campusDetail = detail.clone();
  campusDetail.userData.campusBuildingLight = true;
  return {
    brick: masonryMaterial(true),
    stone: masonryMaterial(false),
    detail,
    campusDetail,
  };
}

// The source walls sometimes start below the sidewalk. Align the ground story
// to the actual paving rather than silently losing the whole entrance floor.
function pedestrianGrade(panel, u, sampleGround, range = 3.2) {
  const base = facadePoint(panel, u, panel.minY);
  const height = panel.maxY - panel.minY;
  for (const distance of [0.35, 0.8, 1.4, 2.1, 3.2, 4, 5].filter(
    (d) => d <= range,
  )) {
    const point = base.clone().addScaledVector(panel.normal, distance);
    const hit = sampleGround(point.x, point.z);
    if (hit && /walk|paving/i.test(hit.name)) {
      const rise = hit.y - base.y;
      return rise >= -0.45 && rise < Math.min(6, height - 3.2) ? rise : null;
    }
  }
  return null;
}

function fitChurch(batch, panel, wall, bounds, stats, sampleGround, detail) {
  const width = panel.maxU - panel.minU;
  const height = panel.maxY - panel.minY;
  const count = Math.max(1, Math.round((width - 0.95) / 4.0));
  const bay = (width - 0.9) / count;
  const sill = Math.max(1.55, height * 0.12);
  const naveHeight = Math.min(12.8, (height - sill) * 0.71);
  const tint = new THREE.Color("#ffffff").lerp(wall, 0.12);
  const doorway = width >= 7 && height >= 7;
  const previous = stats.windows;
  for (let column = 0; column < count; column++) {
    const u = panel.minU + 0.45 + (column + 0.5) * bay;
    const grade =
      doorway && column === Math.floor(count / 2)
        ? pedestrianGrade(panel, u, sampleGround)
        : null;
    const entry = grade !== null;
    const w = Math.min(entry ? 2.4 : 2.9, bay * 0.77);
    const h = entry ? Math.min(4.4, height * 0.63) : naveHeight;
    const y = panel.minY + (entry ? grade + 0.06 : sill) + h / 2;
    const point = facadePoint(panel, u, y);
    if (w < 0.61 || h < 2.2 || point.y - h / 2 < -0.05) continue;
    if (awayFromBounds(point, bounds) || !fits(panel, u, y, w, h)) continue;
    const tile = entry ? 15 : 13 + (column % 2);
    quad(batch, panel, u, y, w, h, 0.107, tint, tile);
    detail.churchArch(u, y, w, h);
    if (entry) stats.entries++;
    stats.windows++;
  }
  if (stats.windows > previous) stats.fenestratedWalls++;
}

function fitFacade(
  batch,
  panel,
  wall,
  style,
  bounds,
  stats,
  sampleGround,
  detail,
  frameWindow,
) {
  if (!style.enabled) {
    fitCampusContext(
      batch,
      panel,
      wall,
      style.type,
      bounds,
      stats,
      sampleGround,
      frameWindow,
    );
    return;
  }
  const width = panel.maxU - panel.minU;
  const height = panel.maxY - panel.minY;
  if (width < 1.15 || height < 3.7) return;
  const mid = (panel.minU + panel.maxU) / 2;
  const grade = pedestrianGrade(
    panel,
    mid,
    sampleGround,
    style.rowhouse ? 5 : 3.2,
  );
  const frontage = grade !== null;
  if (style.type === "church") {
    fitChurch(batch, panel, wall, bounds, stats, sampleGround, detail);
    detail.architecture(grade === null ? 0 : grade + 4);
    detail.finish();
    return;
  }
  const modern = style.modern || style.type === "tower";
  const campus = style.type === "campus";
  const rowhouse = style.rowhouse;
  const edge = frontage ? 0.55 : 0.8;
  const groundHeight = frontage
    ? Math.min((grade ?? 0) + (modern || campus ? 4 : 3.65), height * 0.7)
    : 0;
  const occupied = height - groundHeight;
  const floorHeight = campus ? 3.63 : modern ? 3.48 : 3.17;
  const floors =
    occupied < 2.05 ? 0 : Math.max(1, Math.round(occupied / floorHeight));
  const columns = rowhouse
    ? Math.max(1, Math.round(width / 8.7)) * (style.bays ?? 3)
    : Math.max(
        1,
        Math.round((width - edge * 2) / (campus ? 2.46 : modern ? 2.55 : 2.6)),
      );
  const bay = (width - edge * 2) / columns;
  const story = occupied / Math.max(1, floors);
  const paneTint = new THREE.Color("#ffffff").lerp(wall, 0.12);
  const sill = wall.clone().lerp(trimLight, 0.42);
  const start = panel.minU + edge + bay / 2;
  const before = stats.windows;
  const rows = [];
  for (let row = 0; row < floors; row++) {
    const y = panel.minY + groundHeight + (row + 0.5) * story;
    const h = Math.min(
      modern ? 2.18 : campus ? 2.16 : rowhouse ? 2.12 : 1.96,
      story * (rowhouse ? 0.66 : 0.64),
    );
    rows.push({ y, h });
    for (let column = 0; column < columns; column++) {
      const u = start + column * bay;
      const w = Math.min(
        modern ? 1.92 : campus ? 1.59 : rowhouse ? 1.35 : 1.42,
        bay * (modern ? 0.79 : rowhouse ? 0.58 : 0.66),
      );
      if (
        w < 0.38 ||
        !fits(panel, u, y, w + 0.3, h + 0.35) ||
        awayFromBounds(facadePoint(panel, u, y), bounds)
      )
        continue;
      const variation = style.seed + row * 13 + column * 7;
      const tile = rowhouse
        ? 16 + (variation % 16)
        : windowTile(style.type, variation);
      quad(batch, panel, u, y, w, h, 0.092, paneTint, tile);
      if (campus && row < 2)
        quad(batch, panel, u, y - h / 2 - 0.04, w + 0.16, 0.09, 0.14, sill);
      if (rowhouse) detail.window(u, y, w, h, row);
      else frameWindow(u, y, w, h, row);
      stats.windows++;
    }
  }
  if (frontage && groundHeight >= 2.55) {
    const shop = style.shop && width >= 6;
    const frontColumns = shop ? Math.max(2, Math.floor(width / 3.2)) : columns;
    const groundBay = (width - edge * 2) / frontColumns;
    const residential = rowhouse && !shop;
    const homeBays = style.bays ?? 3;
    for (let column = 0; column < frontColumns; column++) {
      const u = panel.minU + edge + groundBay * (column + 0.5);
      const localGrade = pedestrianGrade(
        panel,
        u,
        sampleGround,
        rowhouse ? 5 : 3.2,
      );
      const entryIndex =
        style.entry ?? (style.seed % 2 === 0 ? 0 : Math.min(2, homeBays - 1));
      const door =
        localGrade !== null &&
        width >= 3.7 &&
        (residential
          ? column % homeBays === Math.min(entryIndex, frontColumns - 1)
          : column === Math.floor(frontColumns / 2));
      if (door && !detail.canEnter(u, localGrade)) continue;
      const h = shop ? 2.6 : residential ? 2.53 : 2.75;
      const doorWidth = Math.min(1.22, groundBay * 0.78);
      const rise =
        residential && door ? detail.entryRise(u, doorWidth, localGrade) : 0.1;
      const y =
        panel.minY + (door ? localGrade + rise + h / 2 : (grade ?? 0) + 1.65);
      const w = Math.min(door ? 1.22 : shop ? 2.65 : 1.25, groundBay * 0.78);
      if (
        w < 0.45 ||
        facadePoint(panel, u, y - h / 2).y < -0.05 ||
        !fits(
          panel,
          u,
          door ? y + 0.12 : y,
          w + 0.42,
          door ? h + 0.21 : h + 0.45,
        ) ||
        awayFromBounds(facadePoint(panel, u, y), bounds)
      )
        continue;
      const variation = style.seed + column;
      const tile =
        campus && door
          ? 8
          : shop || door
            ? 7
            : rowhouse
              ? 16 + (variation % 16)
              : windowTile(style.type, variation);
      quad(batch, panel, u, y, w, h, 0.092, paneTint, tile);
      stats.windows++;
      if (door) {
        stats.entries++;
        detail.entry(u, y - h / 2, w, h, localGrade, residential);
      } else if (!shop) {
        if (rowhouse) detail.window(u, y, w, h, 0);
        else frameWindow(u, y, w, h, 0);
      }
      if (shop && localGrade !== null) detail.shop(u, y, w, h);
    }
    if (
      campus &&
      fits(panel, mid, panel.minY + groundHeight - 0.08, width - 0.22, 0.19)
    )
      quad(
        batch,
        panel,
        mid,
        panel.minY + groundHeight - 0.08,
        width - 0.22,
        0.19,
        0.12,
        sill,
      );
  }
  if (stats.windows > before) {
    stats.fenestratedWalls++;
    detail.architecture(groundHeight);
    detail.fireEscape(rows, start + Math.floor(columns / 2) * bay);
  }
  detail.finish();
}

/** Fit surface art and separately batched 3D joinery to the retained map walls. */
export function buildContextFacades(
  tileRoot,
  { bounds, styleAt, sampleGround, isBlocked },
) {
  const root = new THREE.Group();
  root.name = "Context masonry and windows";
  const stats = { surfaces: 0, fenestratedWalls: 0, windows: 0, entries: 0 };
  const profileIds = new Set();
  const batches = {
    brick: geometryBatch(),
    stone: geometryBatch(),
    detail: geometryBatch(),
    campusDetail: geometryBatch(),
    foundation: geometryBatch(),
    foundationDetail: geometryBatch(),
  };
  batches.detail.foundation = batches.foundationDetail;
  const foundations = [];
  const sourceBaseRepairs = [];
  const baseWalls = { brick: geometryBatch(), stone: geometryBatch() };
  const baseWindows = geometryBatch();
  const baseCampusWindows = geometryBatch();
  batches.campusDetail.foundation = baseCampusWindows;
  const relief = createWindowRelief();
  const onSourceFloor = makeSourceFloorCheck(tileRoot);
  let restoredWindows = 0;
  materials ??= facadeMaterials();
  const neighborhood = createNeighborhoodDetail(
    bounds,
    sampleGround,
    isBlocked,
  );
  const panels = collectWallPanels(tileRoot);
  const planes = new Map();
  for (const panel of panels) {
    const key = `${panel.normal.x.toFixed(3)}:${panel.normal.z.toFixed(3)}:${panel.normal.dot(panel.origin).toFixed(2)}`;
    const siblings = planes.get(key) ?? [];
    siblings.push(panel);
    planes.set(key, siblings);
  }
  for (const siblings of planes.values())
    for (const panel of siblings) {
      const top = facadePoint(panel, (panel.minU + panel.maxU) / 2, panel.maxY);
      panel.roofline = !siblings.some((other) => {
        if (other === panel) return false;
        const delta = top.clone().sub(other.origin);
        const u = other.axis.dot(delta);
        return (
          u > other.minU + 0.05 &&
          u < other.maxU - 0.05 &&
          facadePoint(other, u, other.maxY).y > top.y + 0.3
        );
      });
    }
  for (const sourcePanel of panels) {
    let panel = sourcePanel;
    const center = facadePoint(
      panel,
      (panel.minU + panel.maxU) / 2,
      (panel.minY + panel.maxY) / 2,
    );
    const profile = styleAt?.(center.x, center.y, center.z);
    // Neighboring buildings can share a boundary. Resolve the light schedule
    // inside this wall, while keeping the existing surface treatment.
    center.addScaledVector(panel.normal, -0.1);
    const interiorProfile = styleAt?.(center.x, center.y, center.z) ?? profile;
    const campusLighting = interiorProfile?.campus;
    if (profile?.bin) profileIds.add(profile.bin);
    const grounded = groundTownhouseWall(
      panel,
      profile,
      sampleGround,
      bounds,
      batches.foundation,
    );
    if (grounded) {
      panel = grounded.panel;
      foundations.push(grounded.record);
    }
    const style = neighborhoodStyle(panel, profile);
    const wall = profile?.wall ? new THREE.Color(profile.wall) : panel.tint;
    const frontage =
      pedestrianGrade(
        panel,
        (panel.minU + panel.maxU) / 2,
        sampleGround,
        style.rowhouse ? 5 : 3.2,
      ) !== null;
    stats.surfaces++;
    cladPanel(batches, panel, wall, style.type);
    const repair =
      !grounded &&
      groundMappedWall(
        panel,
        wall,
        style,
        onSourceFloor,
        sampleGround,
        bounds,
        baseWalls,
      );
    if (repair) {
      sourceBaseRepairs.push({
        base: repair.base.toArray(),
        normal: panel.normal.toArray(),
        width: repair.fill.maxU - repair.fill.minU,
        drop: repair.drop,
        sidewalkDistance: repair.distance,
      });
      restoredWindows += addLowerWindows(
        campusLighting ? baseCampusWindows : baseWindows,
        relief,
        repair,
        style,
        wall,
      );
    }
    const detail = neighborhood.forWall(panel, style, wall, frontage);
    const trim = wall.clone().lerp(new THREE.Color(style.trim), 0.79);
    const frameWindow = (u, y, w, h, row) => {
      if ((frontage || repair?.sidewalk) && row < 7)
        relief.add(panel, style.type, trim, u, y, w, h);
    };
    fitFacade(
      campusLighting ? batches.campusDetail : batches.detail,
      panel,
      wall,
      style,
      bounds,
      stats,
      sampleGround,
      detail,
      frameWindow,
    );
  }
  addMesh(root, batches.brick, materials.brick, "Running bond brick");
  addMesh(root, batches.stone, materials.stone, "Stone and masonry walls");
  addMesh(
    root,
    batches.detail,
    materials.detail,
    "Windows, entries and cornices",
  );
  addMesh(
    root,
    batches.campusDetail,
    materials.campusDetail,
    "NYU mapped windows and entries",
  );
  addMesh(
    root,
    batches.foundation,
    materials.brick,
    "Grounded townhouse foundations",
  );
  addMesh(
    root,
    batches.foundationDetail,
    materials.detail,
    "Townhouse foundation openings",
  );
  addMesh(
    root,
    baseWalls.brick,
    materials.brick,
    "Completed brick building bases",
  );
  addMesh(
    root,
    baseWalls.stone,
    materials.stone,
    "Completed stone building bases",
  );
  addMesh(root, baseWindows, materials.detail, "Restored ground-story windows");
  addMesh(
    root,
    baseCampusWindows,
    materials.campusDetail,
    "Restored NYU ground-story windows",
  );
  relief.attach(root);
  stats.windowRelief = relief.count;
  stats.restoredWindows = restoredWindows;
  stats.sourceBaseRepairs = sourceBaseRepairs;
  const modeled = neighborhood.mesh();
  if (modeled) root.add(modeled);
  stats.neighborhood = neighborhood.totals;
  root.userData.facades = stats;
  root.userData.facadeProfileIds = [...profileIds].sort();
  root.userData.frontages = neighborhood.frontages;
  root.userData.stoopObstacles = neighborhood.obstacles;
  root.userData.foundations = foundations;
  return root;
}
