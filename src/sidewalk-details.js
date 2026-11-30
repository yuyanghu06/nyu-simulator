import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { boxObstacle } from "./prop-obstacle.js";
import { chooseSidewalkFixtures } from "./sidewalk-layout.js";
import { createSidewalkArt } from "./sidewalk-art.js";
import { sidewalkModels } from "./sidewalk-models.js";

/** A few shared meshes keep the extra street life inexpensive to draw. */
export function createSidewalkDetails(
  world,
  sampleGround,
  existingObstacles,
  reserved,
) {
  const root = new THREE.Group();
  root.name = "Curbside lamps and neighborhood objects";
  const { selected, counts } = chooseSidewalkFixtures(
    world,
    sampleGround,
    existingObstacles,
    reserved,
  );
  const atlas = createSidewalkArt();
  const batches = { solid: [], light: [], art: [] };
  const obstacles = [],
    lampPools = [],
    fixtures = [];
  for (const item of selected) {
    const frame = new THREE.Matrix4()
      .makeRotationY(item.yaw)
      .setPosition(...item.position);
    const record = { ...item, art: [], obstacles: [] };
    const start = obstacles.length;
    function part(geometry, color, position = [0, 0, 0], type = "solid") {
      geometry.translate(...position);
      if (type !== "art") {
        geometry.computeBoundingBox();
        obstacles.push(
          boxObstacle(geometry.boundingBox, frame, {
            source: `Sidewalk ${item.kind}`,
          }),
        );
        geometry.deleteAttribute("uv");
        const tint = new THREE.Color(color);
        const rgb = new Float32Array(geometry.attributes.position.count * 3);
        for (let i = 0; i < rgb.length; i += 3) tint.toArray(rgb, i);
        geometry.setAttribute("color", new THREE.BufferAttribute(rgb, 3));
      }
      geometry.applyMatrix4(frame);
      batches[type].push(geometry);
    }
    function art(tile, position, width, height, yaw = 0, roll = 0) {
      const geometry = atlas.map(new THREE.PlaneGeometry(width, height), tile);
      geometry.rotateZ(roll).rotateY(yaw);
      part(geometry, null, position, "art");
      const point = new THREE.Vector3(...position).applyMatrix4(frame);
      const normal = new THREE.Vector3(0, 0, 1).applyAxisAngle(
        new THREE.Vector3(0, 1, 0),
        yaw + item.yaw,
      );
      record.art.push({
        tile,
        position: point.toArray(),
        normal: normal.toArray(),
        width,
        height,
        wrap: false,
      });
    }
    function wrap(tile, y, height, radius) {
      const geometry = atlas.map(
        new THREE.CylinderGeometry(
          radius,
          radius,
          height,
          16,
          1,
          true,
          -Math.PI,
          Math.PI * 2,
        ),
        tile,
      );
      part(geometry, null, [0, y, 0], "art");
      record.art.push({
        tile,
        position: new THREE.Vector3(0, y, 0).applyMatrix4(frame).toArray(),
        height,
        radius,
        wrap: true,
      });
    }
    sidewalkModels[item.kind]({
      part,
      box: (size, p, color) => part(new THREE.BoxGeometry(...size), color, p),
      art,
      wrap,
    });
    record.obstacles = obstacles.slice(start);
    if (item.kind === "lamp") {
      const point = new THREE.Vector3(0, 4.49, -0.97).applyMatrix4(frame);
      lampPools.push({ x: point.x, z: point.z, radius: 4.8 });
    }
    fixtures.push(record);
  }
  const materials = {
    solid: new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.86,
    }),
    light: new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.5,
      emissive: "#ffd08c",
      emissiveIntensity: 0,
      userData: { nightEmission: 1.8 },
    }),
    art: new THREE.MeshStandardMaterial({
      map: atlas.texture,
      roughness: 1,
      alphaTest: 0.2,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  };
  for (const [key, geometries] of Object.entries(batches)) {
    if (!geometries.length) continue;
    const geometry = mergeGeometries(geometries);
    const mesh = new THREE.Mesh(geometry, materials[key]);
    mesh.name = `Sidewalk fixtures ${key}`;
    mesh.receiveShadow = true;
    mesh.castShadow = key === "solid";
    root.add(mesh);
    geometries.forEach((g) => g.dispose());
  }
  root.userData.sidewalkFixtures = fixtures;
  root.userData.count = counts;
  return { root, obstacles, lampPools, fixtures, counts };
}
