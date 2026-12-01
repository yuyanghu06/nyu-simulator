import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

function lampGlowTexture() {
  const size = 48;
  const pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const radius = Math.hypot(
        ((x + 0.5) * 2) / size - 1,
        ((y + 0.5) * 2) / size - 1,
      );
      const i = (y * size + x) * 4;
      pixels.fill(255, i, i + 3);
      pixels[i + 3] = 68 * Math.max(0, 1 - radius) ** 1.85;
    }
  }
  const texture = new THREE.DataTexture(pixels, size, size);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

function createLampPools(
  lampPools,
  sampleGround,
  {
    color = "#ffbc70",
    name = "Warm pools under the street and park lamps",
  } = {},
) {
  const patches = lampPools.map(({ x, z, radius }) => {
    const geometry = new THREE.PlaneGeometry(radius * 2, radius * 2, 6, 6);
    geometry.rotateX(-Math.PI / 2);
    geometry.translate(x, 0, z);
    const positions = geometry.getAttribute("position");
    for (let i = 0; i < positions.count; i++) {
      const hit = sampleGround(positions.getX(i), positions.getZ(i));
      positions.setY(i, (hit?.y ?? -0.13) + 0.025);
    }
    return geometry;
  });
  const geometry = mergeGeometries(patches, false);
  patches.forEach((patch) => patch.dispose());
  const material = new THREE.MeshBasicMaterial({
    color,
    map: lampGlowTexture(),
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  return mesh;
}

function createLedStrip({ position, size, rotation, color }) {
  const strip = new THREE.Mesh(
    new THREE.BoxGeometry(...size),
    new THREE.MeshBasicMaterial({ color, toneMapped: false }),
  );
  strip.name = "Architectural LED strip";
  strip.position.fromArray(position);
  strip.rotation.y = rotation;
  return strip;
}

function createArchLights(root, arch) {
  return [-1, 1].map((side) => {
    // Both beams point from the park side toward the existing stone piers.
    const light = new THREE.SpotLight("#ffcb8b", 0, 23, 0.34, 0.72);
    light.name = "Washington Square Arch uplight";
    light.position.copy(
      arch.localToWorld(new THREE.Vector3(side * 5.8, 0.22, 5.0)),
    );
    light.target.position.copy(
      arch.localToWorld(new THREE.Vector3(side * 4.6, 10.8, 1.7)),
    );
    root.add(light, light.target);
    return light;
  });
}

export function createCampusNightLighting(world, dressing) {
  const root = new THREE.Group();
  root.name = "Washington Square nighttime lighting";
  const effects = new THREE.Group();
  effects.visible = false;
  effects.add(
    createLampPools(dressing.lampPools, world.collision.sampleGround),
  );
  const buildingAccents = new THREE.Group();
  buildingAccents.name = "Campus building accent lights";
  buildingAccents.visible = false;
  effects.add(buildingAccents);
  root.add(effects);

  const materials = new Set();
  const buildingMaterials = new Set();
  const plazaPools = [];
  for (const model of [world.root, dressing.root]) {
    model.traverse((object) => {
      const finishes = Array.isArray(object.material)
        ? object.material
        : [object.material];
      for (const material of finishes) {
        if (!material?.userData.nightEmission) continue;
        const schedule = material.userData.campusBuildingLight
          ? buildingMaterials
          : materials;
        schedule.add(material);
      }
      plazaPools.push(...(object.userData.nightPools ?? []));
      for (const accent of object.userData.nightAccents ?? [])
        buildingAccents.add(createLedStrip(accent));
    });
  }
  if (plazaPools.length)
    effects.add(
      createLampPools(plazaPools, world.collision.sampleGround, {
        color: "#ffe7c4",
        name: "Soft light on the paving at Gould Plaza",
      }),
    );
  const arch = world.root.getObjectByName("washington-square-arch");
  const uplights = createArchLights(root, arch);
  let isNight = false;
  let buildingsOn = false;

  function setMaterials(all, enabled) {
    for (const material of all)
      material.emissiveIntensity = enabled
        ? material.userData.nightEmission
        : 0;
  }

  function setNight(enabled, buildingsEnabled = enabled) {
    if (enabled !== isNight) {
      isNight = enabled;
      effects.visible = enabled;
      setMaterials(materials, enabled);
      for (const light of uplights) light.intensity = enabled ? 155 : 0;
    }
    if (buildingsEnabled !== buildingsOn) {
      buildingsOn = buildingsEnabled;
      buildingAccents.visible = buildingsEnabled;
      setMaterials(buildingMaterials, buildingsEnabled);
    }
  }

  return { root, setNight };
}
