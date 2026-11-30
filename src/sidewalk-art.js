import * as THREE from "three";

const grid = 4;
const cell = 256;
const titles = ["LIVE JAZZ", "CHESS CLUB", "ZINE FAIR", "LOST IN NYC"];

/** Original neighborhood flyers, postal notices, stickers and paint tags. */
export function createSidewalkArt() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = grid * cell;
  const ctx = canvas.getContext("2d");
  const paper = ["#ebbbad", "#cab9dc", "#b5c9b4", "#e5d297"];
  function text(value, x, y, size, color = "#252a28", weight = "bold") {
    ctx.font = `${weight} ${size}px sans-serif`;
    ctx.fillStyle = color;
    ctx.fillText(value, x, y, 230);
  }
  function tag(value, color) {
    ctx.translate(18, 30);
    ctx.rotate(-0.13);
    ctx.font = "italic 900 72px sans-serif";
    ctx.lineWidth = 9;
    ctx.strokeStyle = "#263134";
    ctx.strokeText(value, 0, 115, 220);
    ctx.fillStyle = color;
    ctx.fillText(value, 0, 115, 220);
    ctx.lineWidth = 5;
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.moveTo(5, 139);
    ctx.bezierCurveTo(65, 121, 121, 171, 211, 139);
    ctx.stroke();
    for (let i = 0; i < 4; i++)
      ctx.fillRect(31 + i * 47, 134 + (i % 2) * 8, 3, 18 + i * 4);
  }
  function poster(index, small = false) {
    ctx.fillStyle = paper[index % 4];
    ctx.fillRect(7, 7, 242, 242);
    ctx.strokeStyle = "#f7eed4";
    ctx.lineWidth = 5;
    ctx.strokeRect(11, 11, 234, 234);
    text(titles[index % 4], 20, 46, 25);
    text(index % 2 ? "WASHINGTON SQUARE" : "GREENWICH VILLAGE", 20, 68, 12);
    ctx.strokeStyle = "#38483e";
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < 8; i++)
      ctx.lineTo(30 + i * 27, 96 + Math.sin(i * 1.3 + index) * 22);
    ctx.stroke();
    text(index % 2 ? "EVERYONE WELCOME" : "FRIDAY • 7 PM", 20, 158, 20);
    text(small ? "TAKE ONE" : "MUSIC / ART / FRIENDS", 20, 181, 13);
    ctx.fillStyle = "#534d45";
    for (let x = 19; x < 238; x += 13) ctx.fillRect(x, 210, 1, 32);
    ctx.fillStyle = "#d0bf91";
    ctx.fillRect(22, 2, 43, 14);
    ctx.fillRect(184, 237, 49, 13);
  }
  for (let tile = 0; tile < 16; tile++) {
    ctx.save();
    ctx.translate((tile % grid) * cell, Math.floor(tile / grid) * cell);
    if (tile === 0) {
      ctx.fillStyle = "#16477e";
      ctx.fillRect(4, 4, 248, 248);
      ctx.strokeStyle = "#e7eee8";
      ctx.lineWidth = 4;
      ctx.strokeRect(12, 12, 232, 232);
      text("U.S. MAIL", 24, 88, 39, "#f1f0de");
      text("COLLECTION", 26, 138, 23, "#f1f0de");
      text("NEW YORK, NY", 26, 179, 18, "#f1f0de");
      ctx.fillStyle = "#e9e8d5";
      ctx.fillRect(25, 203, 196, 5);
    } else if (tile === 1) {
      ctx.fillStyle = "#e9e4ce";
      ctx.fillRect(7, 7, 242, 242);
      text("COLLECTION", 20, 42, 27);
      text("MON — SAT", 20, 79, 20);
      text("LAST PICKUP", 20, 119, 18);
      text("5:00 PM", 20, 152, 31);
      text("NO SUNDAY SERVICE", 20, 188, 14);
      for (let i = 0; i < 5; i++)
        ctx.fillRect(21, 205 + i * 5, 150 + (i % 2) * 42, 1);
    } else if (tile < 6) poster(tile - 2);
    else if (tile < 10)
      tag(
        ["WSQ", "STAY", "LOWER", "NYC"][tile - 6],
        ["#ded5ae", "#d1b3c8", "#b5caca", "#d9a56b"][tile - 6],
      );
    else if (tile < 12) {
      ctx.fillStyle = tile === 10 ? "#e8d7a1" : "#d7c5d1";
      ctx.fillRect(20, 36, 212, 156);
      text(tile === 10 ? "SUPPORT" : "MAKE", 29, 92, 27);
      text(tile === 10 ? "LOCAL ART" : "SOME NOISE", 29, 139, 25);
      ctx.strokeStyle = "#313e35";
      ctx.lineWidth = 5;
      ctx.strokeRect(20, 36, 212, 156);
    } else if (tile === 12) {
      ctx.fillStyle = "#625d4f";
      ctx.fillRect(2, 2, 252, 252);
      for (let i = 0; i < 4; i++) {
        ctx.save();
        ctx.translate(10 + (i % 2) * 118, 9 + Math.floor(i / 2) * 119);
        ctx.scale(0.46, 0.46);
        poster(i, true);
        ctx.restore();
      }
    } else if (tile === 13) {
      tag("WSQ", "#e2d7bd");
      text("keep the city singing", 14, 229, 17, "#e3c8a9", "normal");
    } else if (tile === 14) {
      poster(2);
      ctx.fillStyle = "#eee8d6";
      ctx.fillRect(105, 108, 128, 95);
      text("OPEN MIC", 111, 145, 18);
      text("THURSDAY", 111, 171, 14);
    } else {
      poster(0);
      ctx.save();
      ctx.translate(69, 62);
      ctx.scale(0.65, 0.65);
      tag("NYC", "#b5caca");
      ctx.restore();
    }
    ctx.restore();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  function map(geometry, tile) {
    const uv = geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(
        i,
        ((tile % grid) + 0.025 + uv.getX(i) * 0.95) / grid,
        1 - (Math.floor(tile / grid) + 0.025 + (1 - uv.getY(i)) * 0.95) / grid,
      );
    }
    return geometry;
  }
  return { texture, map };
}
