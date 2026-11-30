import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { showsCampusPoint } from "../src/campus-extent.js";

const GLB = 0x46546c67;
const JSON_CHUNK = 0x4e4f534a;
const BINARY_CHUNK = 0x004e4942;
const FLOAT = 5126;
const UNSIGNED_SHORT = 5123;
const UNSIGNED_INT = 5125;
const ARRAY_BUFFER = 34962;
const ELEMENT_ARRAY_BUFFER = 34963;
const TRIANGLES = 4;
const positionBytes = 12;
const vertexBytes = 2 * positionBytes;

function readGlb(file) {
  assert(
    file.length >= 28 &&
      file.readUInt32LE(0) === GLB &&
      file.readUInt32LE(4) === 2 &&
      file.readUInt32LE(8) === file.length,
    "Expected a GLB 2.0 file",
  );
  const jsonBytes = file.readUInt32LE(12);
  const binaryHeader = 20 + jsonBytes;
  assert(
    jsonBytes % 4 === 0 &&
      binaryHeader + 8 <= file.length &&
      file.readUInt32LE(16) === JSON_CHUNK &&
      file.readUInt32LE(binaryHeader + 4) === BINARY_CHUNK &&
      file.readUInt32LE(binaryHeader) === file.length - binaryHeader - 8,
    "Expected one JSON chunk followed by one binary chunk",
  );
  return {
    document: JSON.parse(file.toString("utf8", 20, binaryHeader)),
    binary: file.subarray(binaryHeader + 8),
  };
}

function checkScene(document, binary) {
  const { asset, buffers, materials, meshes, nodes, scene, scenes } = document;
  const keys = new Set([
    "asset",
    "extras",
    "accessors",
    "bufferViews",
    "buffers",
    "materials",
    "meshes",
    "nodes",
    "scene",
    "scenes",
  ]);
  assert(
    Object.keys(document).every((key) => keys.has(key)) &&
      asset?.version === "2.0" &&
      buffers?.length === 1 &&
      buffers[0].uri === undefined &&
      buffers[0].byteLength === binary.length &&
      Array.isArray(materials) &&
      Array.isArray(meshes) &&
      meshes.length > 0 &&
      nodes?.length === meshes.length &&
      scene === 0 &&
      scenes?.length === 1,
    "Expected the flat, texture-free street-map export",
  );
  assert.deepEqual(
    scenes[0].nodes,
    meshes.map((_, i) => i),
  );
  for (const [i, node] of nodes.entries())
    assert(
      node.mesh === i &&
        Object.keys(node).every((key) =>
          ["name", "mesh", "extras"].includes(key),
        ),
      "Expected one untransformed node per mesh, in draw order",
    );
}

function readSurface(document, binary, mesh) {
  const [primitive] = mesh.primitives;
  assert(
    mesh.primitives.length === 1 &&
      typeof mesh.name === "string" &&
      primitive.mode === TRIANGLES &&
      primitive.indices === undefined &&
      primitive.targets === undefined &&
      primitive.extensions === undefined &&
      document.materials[primitive.material],
    `Expected one unindexed triangle primitive in ${mesh.name}`,
  );
  assert.deepEqual(Object.keys(primitive.attributes).sort(), [
    "NORMAL",
    "POSITION",
  ]);
  const position = document.accessors[primitive.attributes.POSITION];
  const normal = document.accessors[primitive.attributes.NORMAL];
  for (const accessor of [position, normal])
    assert(
      accessor?.componentType === FLOAT &&
        accessor.type === "VEC3" &&
        !accessor.normalized &&
        !accessor.sparse,
      `Expected Float32 positions and normals in ${mesh.name}`,
    );
  const view = document.bufferViews[position.bufferView];
  const offset = view.byteOffset ?? 0;
  assert(
    Number.isInteger(position.count) &&
      position.count > 0 &&
      position.count % 3 === 0 &&
      normal.count === position.count &&
      normal.bufferView === position.bufferView &&
      (position.byteOffset ?? 0) === 0 &&
      normal.byteOffset === positionBytes &&
      normal.min === undefined &&
      normal.max === undefined &&
      view.buffer === 0 &&
      view.byteStride === vertexBytes &&
      view.target === ARRAY_BUFFER &&
      view.byteLength === position.count * vertexBytes &&
      Number.isInteger(offset) &&
      offset >= 0 &&
      offset % 4 === 0 &&
      offset + view.byteLength <= binary.length,
    `Unexpected position/normal layout in ${mesh.name}`,
  );
  return {
    primitive,
    position,
    normal,
    bytes: binary.subarray(offset, offset + view.byteLength),
  };
}

function selectTriangles(bytes) {
  const vertices = new Map();
  const records = [];
  const indices = [];
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  const touchesCampus = (offset) =>
    showsCampusPoint(bytes.readFloatLE(offset), bytes.readFloatLE(offset + 8));
  for (let a = 0; a < bytes.length; a += 3 * vertexBytes) {
    const b = a + vertexBytes;
    const c = b + vertexBytes;
    if (!touchesCampus(a) && !touchesCampus(b) && !touchesCampus(c)) continue;
    for (const offset of [a, b, c]) {
      const record = bytes.subarray(offset, offset + vertexBytes);
      const key = record.toString("hex");
      let index = vertices.get(key);
      if (index === undefined) {
        index = records.length;
        vertices.set(key, index);
        records.push(record);
        for (let axis = 0; axis < 3; axis++) {
          const value = record.readFloatLE(4 * axis);
          min[axis] = Math.min(min[axis], value);
          max[axis] = Math.max(max[axis], value);
        }
      }
      indices.push(index);
    }
  }
  return { records, indices, min, max };
}

function encodeIndices(indices, componentType) {
  const short = componentType === UNSIGNED_SHORT;
  const bytes = Buffer.alloc(indices.length * (short ? 2 : 4));
  for (const [i, index] of indices.entries()) {
    if (short) bytes.writeUInt16LE(index, 2 * i);
    else bytes.writeUInt32LE(index, 4 * i);
  }
  return bytes;
}

function pack(document, binary) {
  checkScene(document, binary);
  const packed = {
    ...document,
    accessors: [],
    bufferViews: [],
    buffers: [],
    meshes: [],
    nodes: [],
    scenes: [{ ...document.scenes[0], nodes: [] }],
  };
  const parts = [];
  const stats = [];
  let length = 0;
  function appendView(bytes, layout) {
    const padding = (4 - (length % 4)) % 4;
    if (padding) parts.push(Buffer.alloc(padding));
    const byteOffset = length + padding;
    parts.push(bytes);
    length = byteOffset + bytes.length;
    const view = { buffer: 0, byteOffset, byteLength: bytes.length, ...layout };
    return packed.bufferViews.push(view) - 1;
  }

  for (const [i, mesh] of document.meshes.entries()) {
    const { primitive, position, normal, bytes } = readSurface(
      document,
      binary,
      mesh,
    );
    const { records, indices, min, max } = selectTriangles(bytes);
    stats.push({
      surface: mesh.name,
      triangles: indices.length / 3,
      vertices: records.length,
    });
    if (!indices.length) continue;

    const vertexView = appendView(Buffer.concat(records), {
      byteStride: vertexBytes,
      target: ARRAY_BUFFER,
    });
    const componentType =
      records.length <= 65535 ? UNSIGNED_SHORT : UNSIGNED_INT;
    const indexView = appendView(encodeIndices(indices, componentType), {
      target: ELEMENT_ARRAY_BUFFER,
    });
    const positionId =
      packed.accessors.push({
        ...position,
        count: records.length,
        bufferView: vertexView,
        min,
        max,
      }) - 1;
    const normalId =
      packed.accessors.push({
        ...normal,
        count: records.length,
        bufferView: vertexView,
      }) - 1;
    const indexId =
      packed.accessors.push({
        bufferView: indexView,
        componentType,
        count: indices.length,
        type: "SCALAR",
      }) - 1;
    const meshId =
      packed.meshes.push({
        ...mesh,
        primitives: [
          {
            ...primitive,
            attributes: { POSITION: positionId, NORMAL: normalId },
            indices: indexId,
          },
        ],
      }) - 1;
    packed.scenes[0].nodes.push(
      packed.nodes.push({ ...document.nodes[i], mesh: meshId }) - 1,
    );
  }
  assert(
    packed.meshes.length > 0,
    "No source triangles touch the visible campus",
  );
  packed.buffers.push({ ...document.buffers[0], byteLength: length });
  return { document: packed, binary: Buffer.concat(parts, length), stats };
}

function encodeGlb(document, binary) {
  const json = Buffer.from(JSON.stringify(document));
  const jsonPadding = Buffer.alloc((4 - (json.length % 4)) % 4, 0x20);
  const binaryPadding = Buffer.alloc((4 - (binary.length % 4)) % 4);
  const header = Buffer.alloc(20);
  const binaryHeader = Buffer.alloc(8);
  header.writeUInt32LE(GLB, 0);
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(
    28 +
      json.length +
      jsonPadding.length +
      binary.length +
      binaryPadding.length,
    8,
  );
  header.writeUInt32LE(json.length + jsonPadding.length, 12);
  header.writeUInt32LE(JSON_CHUNK, 16);
  binaryHeader.writeUInt32LE(binary.length + binaryPadding.length, 0);
  binaryHeader.writeUInt32LE(BINARY_CHUNK, 4);
  return Buffer.concat([
    header,
    json,
    jsonPadding,
    binaryHeader,
    binary,
    binaryPadding,
  ]);
}

const [input, output, ...extra] = process.argv.slice(2);
assert(
  input && output && !extra.length,
  "Usage: node scripts/pack-street-map.mjs <input.glb> <output.glb>",
);
assert.notEqual(
  resolve(input),
  resolve(output),
  "Choose a separate output file",
);
const source = await readFile(input);
const { document, binary } = readGlb(source);
const packed = pack(document, binary);
const result = encodeGlb(packed.document, packed.binary);
await writeFile(output, result);
console.table(packed.stats);
console.log(`${source.length} bytes → ${result.length} bytes`);
