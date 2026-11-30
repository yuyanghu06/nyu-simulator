import * as THREE from "three";
import { createTrimBatch } from "./nyu-trim.js";
import { facadePoint } from "./wall-panels.js";
import {
  fits,
  awayFromBounds,
  hasSidewalkApproach,
} from "./facade-geometry.js";

const iron = "#343936";
const glass = "#475e62";
const brass = "#ae9461";

export function createNeighborhoodDetail(bounds, sampleGround, isBlocked) {
  const batch = createTrimBatch("Individual building exterior detail");
  const obstacles = [];
  const frontages = [];
  const totals = {
    detailedWalls: 0,
    framedWindows: 0,
    cornices: 0,
    stoops: 0,
    storefronts: 0,
    fireEscapes: 0,
    boxes: 0,
  };

  function forWall(panel, style, wall, frontage) {
    const width = panel.maxU - panel.minU;
    const height = panel.maxY - panel.minY;
    const mid = (panel.minU + panel.maxU) / 2;
    const trim = new THREE.Color(style.trim);
    const darkTrim = trim.clone().multiplyScalar(0.72);
    const angle = Math.atan2(-panel.axis.z, panel.axis.x);
    const enabled = style.enabled && width > 2 && height > 3.7;
    const before = totals.boxes;
    const report = {
      id: style.id,
      type: style.type,
      windows: 0,
      entry: null,
      entries: [],
      position: facadePoint(
        panel,
        mid,
        (panel.minY + panel.maxY) / 2,
      ).toArray(),
      normal: panel.normal.toArray(),
      cornice: style.cornice,
      doorColor: style.door,
      trim: style.trim,
      shop: false,
      fireEscape: false,
    };
    function box(u, y, offset, w, h, d, color) {
      if (!enabled || !fits(panel, u, y, w, h)) return false;
      const point = facadePoint(panel, u, y, offset);
      if (awayFromBounds(point, bounds)) return false;
      batch.box(point.x, point.y, point.z, w, h, d, angle, color);
      totals.boxes++;
      return true;
    }
    function sill(u, y, w, projection = 0.28) {
      box(u, y, 0.12 + projection / 2, w, 0.13, projection, trim);
    }
    function window(u, y, w, h, row) {
      if (!enabled || !frontage || row > 5) return;
      // Deep trim is concentrated on the lower stories seen from the street.
      const full = style.rowhouse || row < 4;
      sill(u, y - h / 2 - 0.04, w + 0.24, style.modern ? 0.18 : 0.3);
      if (full) {
        box(
          u,
          y + h / 2 + 0.03,
          0.17,
          w + 0.28,
          style.rowhouse ? 0.18 : 0.12,
          0.22,
          trim,
        );
        for (const side of [-1, 1])
          box(
            u + side * (w / 2 + 0.035),
            y,
            0.14,
            0.085,
            h,
            0.13,
            style.modern ? iron : darkTrim,
          );
        box(
          u,
          y,
          0.117,
          0.045,
          h - 0.14,
          0.045,
          style.modern ? iron : "#b8b6a5",
        );
        box(
          u,
          y - 0.04,
          0.119,
          w - 0.1,
          0.045,
          0.045,
          style.modern ? iron : "#b8b6a5",
        );
      }
      if (style.rowhouse && style.cornice === 2 && row < 2) {
        box(u, y + h / 2 + 0.18, 0.23, w + 0.4, 0.1, 0.33, trim);
        for (const side of [-1, 1])
          box(
            u + side * w * 0.4,
            y + h / 2 + 0.08,
            0.2,
            0.12,
            0.16,
            0.22,
            darkTrim,
          );
      }
      if (style.rowhouse && row === 0 && style.seed % 3 === 0) {
        box(u, y - h / 2 - 0.2, 0.28, w * 0.85, 0.25, 0.4, "#5b5543");
        box(u, y - h / 2 - 0.04, 0.28, w * 0.8, 0.13, 0.35, "#4c633c");
      }
      totals.framedWindows++;
      report.windows++;
    }
    function architecture(groundHeight) {
      if (!enabled) return;
      if (frontage && groundHeight > 0) {
        for (const [dy, h, d] of [
          [-0.12, 0.18, 0.23],
          [0.07, 0.09, 0.31],
        ])
          box(
            mid,
            panel.minY + groundHeight + dy,
            0.1 + d / 2,
            width - 0.24,
            h,
            d,
            trim,
          );
        // Rusticated stone bases and corner piers retain the source wall's hue.
        for (const side of [-1, 1]) {
          const u = mid + side * (width / 2 - 0.22);
          const base = panel.minY + groundHeight * 0.5;
          box(u, base, 0.11, 0.26, groundHeight - 0.18, 0.13, darkTrim);
          if (style.type === "tower") {
            box(
              u,
              (panel.minY + panel.maxY) / 2,
              0.17,
              0.28,
              height - 0.5,
              0.22,
              trim,
            );
          }
        }
      }
      if (style.modern) {
        if (width > 6)
          for (let u = panel.minU + 3.1; u < panel.maxU - 1; u += 5.8)
            box(
              u,
              (panel.minY + panel.maxY) / 2,
              0.15,
              0.14,
              height - 0.3,
              0.18,
              trim,
            );
        if (panel.roofline)
          box(mid, panel.maxY - 0.22, 0.18, width - 0.2, 0.28, 0.28, trim);
      } else if (panel.roofline) {
        const layers =
          style.cornice === 0
            ? [
                [-0.42, 0.16, 0.28],
                [-0.2, 0.17, 0.45],
              ]
            : style.cornice === 1
              ? [
                  [-0.6, 0.12, 0.23],
                  [-0.37, 0.2, 0.37],
                  [-0.14, 0.13, 0.56],
                ]
              : [
                  [-0.57, 0.13, 0.32],
                  [-0.27, 0.26, 0.5],
                ];
        let added = false;
        for (const [dy, h, d] of layers)
          added =
            box(
              mid,
              panel.maxY + dy,
              0.06 + d / 2,
              width - 0.2,
              h,
              d,
              style.rowhouse ? darkTrim : trim,
            ) || added;
        if (added) totals.cornices++;
        if (frontage && (style.rowhouse || style.cornice === 1))
          for (let u = panel.minU + 0.45; u < panel.maxU - 0.3; u += 0.55)
            box(u, panel.maxY - 0.54, 0.22, 0.13, 0.24, 0.26, darkTrim);
        // High buildings keep their existing stepped silhouette, with masonry ribs.
        if (style.type === "tower")
          for (let u = panel.minU + 0.45; u < panel.maxU - 0.4; u += 3.05)
            box(
              u,
              (panel.minY + panel.maxY) / 2,
              0.1,
              0.18,
              height - 0.55,
              0.12,
              darkTrim,
            );
      }
    }
    function entryRise(u, w, grade) {
      if (!enabled || grade < 0) return 0.1;
      const base = panel.minY + grade;
      const outer = facadePoint(panel, u, base, 0.65);
      const hit = sampleGround(outer.x, outer.z);
      if (
        !hit ||
        !/walk|paving/i.test(hit.name) ||
        Math.abs(hit.y - outer.y) > 0.12
      )
        return 0.1;
      return fits(panel, u, base + 0.1, w + 0.35, 0.2) &&
        fits(panel, u, base + 0.3, w + 0.23, 0.2)
        ? 0.4
        : 0.1;
    }
    function entry(u, bottom, w, h, grade, residential) {
      if (!enabled) return;
      for (const side of [-1, 1])
        box(
          u + side * (w / 2 + 0.13),
          bottom + h * 0.5,
          0.2,
          0.19,
          h + 0.12,
          0.27,
          trim,
        );
      box(u, bottom + h + 0.1, 0.25, w + 0.52, 0.21, 0.38, trim);
      if (residential) {
        box(u, bottom + h * 0.43, 0.132, w - 0.1, h * 0.84, 0.07, style.door);
        for (const side of [-1, 1]) {
          for (const t of [0.2, 0.57])
            box(
              u + side * w * 0.23,
              bottom + h * t,
              0.181,
              w * 0.34,
              h * 0.24,
              0.045,
              darkTrim.clone().multiplyScalar(0.48),
            );
          box(
            u + side * w * 0.23,
            bottom + h * 0.57,
            0.209,
            w * 0.27,
            h * 0.2,
            0.025,
            style.door,
          );
        }
        box(u, bottom + h * 0.9, 0.15, w - 0.18, h * 0.14, 0.07, glass);
        for (let t = -0.25; t <= 0.25; t += 0.25)
          box(u + w * t, bottom + h * 0.9, 0.2, 0.035, h * 0.14, 0.04, brass);
        box(u + w * 0.29, bottom + h * 0.44, 0.23, 0.045, 0.23, 0.08, brass);
        box(u + w * 0.68, bottom + h * 0.58, 0.2, 0.11, 0.15, 0.07, brass);
        const rise = bottom - (panel.minY + grade);
        if (grade >= 0 && rise > 0.17 && rise < 0.61) {
          const depth = 0.56;
          const p = facadePoint(panel, u, panel.minY + grade);
          const outer = p.clone().addScaledVector(panel.normal, 0.65);
          const hit = sampleGround(outer.x, outer.z);
          if (
            hit &&
            /walk|paving/i.test(hit.name) &&
            Math.abs(hit.y - p.y) < 0.12
          ) {
            const lower = box(
              u,
              panel.minY + grade + rise * 0.25,
              0.35,
              w + 0.35,
              rise * 0.5,
              depth,
              trim,
            );
            const upper = box(
              u,
              panel.minY + grade + rise * 0.75,
              0.2,
              w + 0.23,
              rise * 0.5,
              0.3,
              trim,
            );
            for (const side of [-1, 1]) {
              const x = u + side * (w / 2 + 0.22);
              for (const d of [0.16, 0.53])
                box(x, bottom + 0.42, d, 0.045, 0.84, 0.045, iron);
              box(x, bottom + 0.82, 0.34, 0.045, 0.045, 0.43, iron);
            }
            const ring = [
              [-0.5, 0.04],
              [0.5, 0.04],
              [0.5, 0.65],
              [-0.5, 0.65],
            ].map(([a, d]) => {
              const v = facadePoint(
                panel,
                u + a * (w + 0.48),
                panel.minY + grade,
                d,
              );
              return [v.x, v.z];
            });
            if (lower && upper) {
              obstacles.push(ring);
              totals.stoops++;
            }
          }
        }
      } else {
        box(u, bottom + h * 0.5, 0.16, 0.05, h, 0.06, iron);
        for (const side of [-1, 1])
          box(
            u + side * w * 0.16,
            bottom + h * 0.44,
            0.23,
            0.04,
            0.38,
            0.08,
            brass,
          );
        if (style.modern || style.type === "tower") {
          box(
            u,
            bottom + h + 0.32,
            0.42,
            w + 1.1,
            0.13,
            0.76,
            style.modern ? iron : trim,
          );
          for (const side of [-1, 1])
            box(
              u + side * (w / 2 + 0.42),
              bottom + h * 0.5,
              0.63,
              0.075,
              h,
              0.075,
              iron,
            );
        }
      }
      const point = facadePoint(panel, u, bottom);
      report.entry = {
        position: point.toArray(),
        normal: panel.normal.toArray(),
        rise: bottom - panel.minY - grade,
        width: w,
        height: h,
      };
      report.entry.sidewalkDistance = [0.35, 0.8, 1.4, 2.1, 3.2, 4, 5].find(
        (d) => {
          const p = point.clone().addScaledVector(panel.normal, d);
          const ground = sampleGround(p.x, p.z);
          return (
            ground &&
            /walk|paving/i.test(ground.name) &&
            Math.abs(ground.y - (point.y - report.entry.rise)) < 0.2
          );
        },
      );
      report.entries.push(report.entry);
    }
    function shop(u, y, w, h) {
      if (!enabled) return;
      for (const side of [-1, 1])
        box(u + side * (w / 2 + 0.06), y, 0.17, 0.12, h + 0.15, 0.2, iron);
      box(u, y - h / 2, 0.2, w + 0.1, 0.12, 0.27, trim);
      box(u, y + h / 2 + 0.18, 0.26, w + 0.12, 0.3, 0.33, style.door);
      const awning = ["#4d6557", "#805f4e", "#4f5c6d", "#786b4c"][
        style.seed % 4
      ];
      box(u, y + h / 2 + 0.04, 0.47, w + 0.15, 0.09, 0.8, awning);
      box(u, y + h / 2 - 0.07, 0.82, w + 0.15, 0.19, 0.08, awning);
      // Pale seams break up the canopy; no fictitious real business names.
      for (let du = -w * 0.4; du < w * 0.5; du += 0.42)
        box(u + du, y + h / 2 - 0.07, 0.87, 0.07, 0.18, 0.03, "#c5bca5");
      box(u, y - 0.3, 0.145, w * 0.76, 0.08, 0.07, "#8e8870");
      totals.storefronts++;
      report.shop = true;
    }
    function fireEscape(rows, u) {
      if (!enabled || !frontage || !style.fireEscape || rows.length < 2) return;
      let platforms = 0;
      const w = Math.min(2.3, width * 0.4);
      for (const { y, h } of rows.slice(0, 6)) {
        const base = y - h / 2 - 0.22;
        if (!fits(panel, u, base + 0.45, w + 0.1, 1.1)) continue;
        box(u, base, 0.52, w, 0.09, 0.94, iron);
        box(u, base + 0.84, 0.96, w, 0.055, 0.055, iron);
        for (let du = -w / 2; du <= w / 2 + 0.01; du += 0.25)
          box(u + du, base + 0.43, 0.96, 0.035, 0.83, 0.035, iron);
        for (const side of [-1, 1])
          box(u + (side * w) / 2, base + 0.84, 0.54, 0.045, 0.045, 0.86, iron);
        const ladder = u + w * 0.32;
        for (const side of [-1, 1])
          box(ladder + side * 0.23, base + 1.48, 0.6, 0.045, 2.9, 0.055, iron);
        for (let dy = 0.15; dy < 2.9; dy += 0.29)
          box(ladder, base + dy, 0.61, 0.49, 0.035, 0.045, iron);
        platforms++;
      }
      if (platforms) {
        totals.fireEscapes++;
        report.fireEscape = true;
      }
    }
    function churchArch(u, y, w, h) {
      if (!enabled) return;
      // Match the rounded top already painted by the stained-glass atlas.
      const spring = y + h * 0.11;
      for (const side of [-1, 1])
        box(
          u + side * w * 0.36,
          y - h * 0.12,
          0.18,
          w * 0.1,
          h * 0.62,
          0.23,
          trim,
        );
      for (let i = 0; i <= 14; i++) {
        const a = (i / 14) * Math.PI;
        box(
          u + Math.cos(a) * w * 0.36,
          spring + Math.sin(a) * h * 0.34,
          0.21,
          w * 0.115,
          h * 0.065,
          0.31,
          trim,
        );
      }
      sill(u, y - h * 0.46, w * 0.82, 0.36);
    }
    function finish() {
      if (totals.boxes > before) {
        totals.detailedWalls++;
        if (frontage) frontages.push(report);
      }
    }
    return {
      window,
      entryRise,
      canEnter: (u, grade) =>
        hasSidewalkApproach(
          panel,
          u,
          grade,
          bounds,
          sampleGround,
          isBlocked,
          style.rowhouse ? 5 : 3.5,
        ),
      architecture,
      entry,
      shop,
      fireEscape,
      churchArch,
      finish,
    };
  }
  function mesh() {
    const result = batch.mesh();
    if (result) result.receiveShadow = true;
    return result;
  }
  return { forWall, mesh, totals, obstacles, frontages };
}
