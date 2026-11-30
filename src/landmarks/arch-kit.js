import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Bake small stone parts into one draw call, including their subtle color variation.
export function stoneBuilder() {
  const pieces = [];
  const add = (geometry, color = "#e7e4dd", matrix) => {
    if (matrix) geometry.applyMatrix4(matrix);
    const vertexCount = geometry.attributes.position.count;
    // The merge requires every piece to use indices. Keep the shared vertices
    // on curved pieces and preserve the order of already unindexed triangles.
    if (!geometry.index)
      geometry.setIndex(Array.from({ length: vertexCount }, (_, i) => i));
    geometry.deleteAttribute("uv");
    const tint = new THREE.Color(color);
    const colors = new Float32Array(vertexCount * 3);
    for (let i = 0; i < colors.length; i += 3) tint.toArray(colors, i);
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    pieces.push(geometry);
  };
  const transform = (position, rotation = [0, 0, 0], scale = [1, 1, 1]) =>
    new THREE.Matrix4().compose(
      new THREE.Vector3(...position),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation)),
      new THREE.Vector3(...scale),
    );
  const box = (x, y, z, w, h, d, color, rotation) =>
    add(new THREE.BoxGeometry(w, h, d), color, transform([x, y, z], rotation));
  const ellipsoid = (x, y, z, w, h, d, color, rotation) =>
    add(
      new THREE.SphereGeometry(1, 10, 6),
      color,
      transform([x, y, z], rotation, [w, h, d]),
    );
  const tube = (points, radius, color, segments = 24) => {
    const path = new THREE.CatmullRomCurve3(
      points.map((p) => new THREE.Vector3(...p)),
    );
    add(new THREE.TubeGeometry(path, segments, radius, 6, false), color);
  };
  const ring = (x, y, z, radius, thickness, color) =>
    add(
      new THREE.TorusGeometry(radius, thickness, 6, 32),
      color,
      transform([x, y, z]),
    );
  const finish = (name) => {
    const geometry = mergeGeometries(pieces, false);
    pieces.forEach((g) => g.dispose());
    const mesh = new THREE.Mesh(
      geometry,
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }),
    );
    mesh.name = name;
    return mesh;
  };
  return { add, box, ellipsoid, tube, ring, transform, finish };
}

export function archBand(
  builder,
  radius,
  width,
  spring,
  depth,
  z,
  color,
  start = 0,
  end = Math.PI,
) {
  const shape = new THREE.Shape();
  shape.absarc(0, spring, radius + width, start, end, false);
  shape.absarc(0, spring, radius, end, start, true);
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
    curveSegments: Math.max(2, Math.ceil((48 * (end - start)) / Math.PI)),
  });
  geometry.translate(0, 0, z - depth / 2);
  builder.add(geometry, color);
}

export function addInscription(root, side, lines, width, y, height) {
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 384;
  const c = canvas.getContext("2d");
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = "46px Georgia, serif";
  for (let i = 0; i < lines.length; i++) {
    const py = 192 + (i - (lines.length - 1) / 2) * 90;
    c.fillStyle = "rgba(255,255,247,0.52)";
    c.fillText(lines[i], 1025, py + 2, 1970);
    c.fillStyle = "rgba(105,103,95,0.66)";
    c.fillText(lines[i], 1024, py, 1970);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshStandardMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
      roughness: 1,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  mesh.position.set(0, y, side * 2.87);
  mesh.rotation.y = side < 0 ? Math.PI : 0;
  mesh.name =
    side > 0 ? "North dedication inscription" : "South Washington quotation";
  root.add(mesh);
}
