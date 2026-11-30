import * as THREE from "three";

const cube = new THREE.BoxGeometry(1, 1, 1);

export function createTrimBatch(name, onBox) {
  const positions = [];
  const normals = [];
  const colors = [];
  const indices = [];
  const matrix = new THREE.Matrix4();
  const normalMatrix = new THREE.Matrix3();
  const transform = new THREE.Object3D();
  const vector = new THREE.Vector3();
  const basePosition = cube.getAttribute("position");
  const baseNormal = cube.getAttribute("normal");

  function box(x, y, z, width, height, depth, angle, color) {
    transform.position.set(x, y, z);
    transform.rotation.y = angle;
    transform.scale.set(width, height, depth);
    transform.updateMatrix();
    matrix.copy(transform.matrix);
    onBox?.(matrix);
    normalMatrix.getNormalMatrix(matrix);
    const offset = positions.length / 3;
    const tint = color.isColor ? color : new THREE.Color(color);
    for (let i = 0; i < basePosition.count; i++) {
      vector.fromBufferAttribute(basePosition, i).applyMatrix4(matrix);
      positions.push(vector.x, vector.y, vector.z);
      vector.fromBufferAttribute(baseNormal, i).applyNormalMatrix(normalMatrix);
      normals.push(vector.x, vector.y, vector.z);
      colors.push(tint.r, tint.g, tint.b);
    }
    for (const index of cube.index.array) indices.push(offset + index);
  }

  function mesh() {
    if (!indices.length) return null;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(positions, 3),
    );
    geometry.setAttribute(
      "normal",
      new THREE.Float32BufferAttribute(normals, 3),
    );
    geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices);
    geometry.computeBoundingSphere();
    const material = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.84,
    });
    const result = new THREE.Mesh(geometry, material);
    result.name = name;
    return result;
  }

  return { box, mesh };
}

export function collectFacadeTriangles(root, paint) {
  root.updateMatrixWorld(true);
  const inverse = root.matrixWorld.clone().invert();
  const result = [];
  root.traverse((object) => {
    if (!object.isMesh) return;
    const geometry = object.geometry;
    const positions = geometry.getAttribute("position");
    const colors = geometry.getAttribute("color");
    const index = geometry.index;
    const matrix = new THREE.Matrix4().multiplyMatrices(
      inverse,
      object.matrixWorld,
    );
    for (let i = 0; i < (index?.count ?? positions.count); i += 3) {
      const vertexIds = [0, 1, 2].map((j) => index?.getX(i + j) ?? i + j);
      const materialIndex =
        geometry.groups.find(
          ({ start, count }) => i >= start && i < start + count,
        )?.materialIndex ?? 0;
      const material = Array.isArray(object.material)
        ? object.material[materialIndex]
        : object.material;
      const vertexPaint = colors
        ? new THREE.Color().fromBufferAttribute(colors, vertexIds[0])
        : material.color;
      const role = paint(vertexPaint, material);
      if (!role) continue;
      const points = vertexIds.map((j) =>
        new THREE.Vector3()
          .fromBufferAttribute(positions, j)
          .applyMatrix4(matrix),
      );
      const [a, b, c] = points;
      const normal = b.clone().sub(a).cross(c.clone().sub(a));
      const area = normal.length() / 2;
      if (area < 0.0001 || Math.abs(normal.y) > area * 0.03) continue;
      normal.setY(0).normalize();
      result.push({
        points,
        shape: new THREE.Triangle(a, b, c),
        normal,
        distance: normal.dot(a),
        area,
        color: vertexPaint,
        role,
      });
    }
  });
  return result;
}

/** Weld only matching points in one plane. Separate panes remain separate. */
export function findFacadePatches(triangles) {
  const owners = new Map();
  const parents = triangles.map((_, i) => i);
  function find(i) {
    while (parents[i] !== i) {
      parents[i] = parents[parents[i]];
      i = parents[i];
    }
    return i;
  }
  triangles.forEach(({ points, normal, distance, color }, index) => {
    const plane = `${normal.x.toFixed(2)},${normal.z.toFixed(2)},${distance.toFixed(2)},${color.getHex()}`;
    for (const point of points) {
      const key = `${plane}:${point.x.toFixed(3)},${point.y.toFixed(3)},${point.z.toFixed(3)}`;
      const previous = owners.get(key);
      if (previous === undefined) owners.set(key, index);
      else parents[find(index)] = find(previous);
    }
  });
  const components = new Map();
  triangles.forEach((triangle, i) => {
    const id = find(i);
    if (!components.has(id)) components.set(id, []);
    components.get(id).push(triangle);
  });
  return Array.from(components.values(), (faces) => {
    const { normal, distance, color } = faces[0];
    const tangent = new THREE.Vector3(normal.z, 0, -normal.x);
    let left = Infinity;
    let right = -Infinity;
    let bottom = Infinity;
    let top = -Infinity;
    let area = 0;
    for (const face of faces) {
      area += face.area;
      for (const point of face.points) {
        const u = point.dot(tangent);
        left = Math.min(left, u);
        right = Math.max(right, u);
        bottom = Math.min(bottom, point.y);
        top = Math.max(top, point.y);
      }
    }
    return {
      faces,
      normal,
      tangent,
      distance,
      left,
      right,
      bottom,
      top,
      color,
      area,
    };
  });
}

export function placeOnFace(batch, face) {
  const origin = face.normal.clone().multiplyScalar(face.distance);
  const rotation = Math.atan2(-face.tangent.z, face.tangent.x);
  return (u, y, offset, width, height, depth, color) => {
    batch.box(
      origin.x + face.tangent.x * u + face.normal.x * offset,
      y,
      origin.z + face.tangent.z * u + face.normal.z * offset,
      width,
      height,
      depth,
      rotation,
      color,
    );
  };
}
