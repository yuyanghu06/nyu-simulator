import * as THREE from "three";

let foliageMaterial;

export function sharedFoliageMaterial() {
  if (foliageMaterial) return foliageMaterial;

  const size = 96;
  const pixels = new Uint8Array(size * size * 4);
  let seed = 81;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const dabs = Array.from({ length: 38 }, () => {
    const angle = random() * Math.PI * 2;
    return {
      x: random(),
      y: random(),
      cos: Math.cos(angle),
      sin: Math.sin(angle),
      width: 0.034 + random() * 0.029,
      length: 0.062 + random() * 0.053,
      tone: 0.76 + random() * 0.24,
    };
  });
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let shade = 0.89;
      for (const leaf of dabs) {
        const dx = x / size - leaf.x;
        const dy = y / size - leaf.y;
        const wrappedX = dx - Math.round(dx);
        const wrappedY = dy - Math.round(dy);
        const along = (wrappedX * leaf.cos + wrappedY * leaf.sin) / leaf.length;
        const across = (wrappedY * leaf.cos - wrappedX * leaf.sin) / leaf.width;
        const edge = along * along + across * across + Math.abs(along) * 0.16;
        if (edge >= 1) continue;
        const coverage = 1 - THREE.MathUtils.smoothstep(edge, 0.83, 1);
        const litSide = across > 0 ? 0.022 : 0;
        shade = THREE.MathUtils.lerp(shade, leaf.tone + litSide, coverage);
      }
      const offset = (y * size + x) * 4;
      pixels[offset] = Math.min(255, shade * 255);
      pixels[offset + 1] = Math.min(255, (shade + 0.011) * 255);
      pixels[offset + 2] = Math.min(255, (shade - 0.018) * 255);
      pixels[offset + 3] = 255;
    }
  }
  const map = new THREE.DataTexture(pixels, size, size);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  foliageMaterial = new THREE.MeshStandardMaterial({
    map,
    roughness: 1,
    vertexColors: true,
  });
  return foliageMaterial;
}

function paintLeaves(geometry, strength) {
  const positions = geometry.attributes.position;
  const colors = new Float32Array(positions.count * 3);
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    const y = positions.getY(i);
    const z = positions.getZ(i);
    const paint = Math.sin(x * 17.3 + z * 11.5 + y * 13.1) * strength;
    const light = 0.86 + (y + 0.5) * 0.22 + paint;
    colors.set([light - 0.03, light, light + 0.035 - y * 0.08], i * 3);
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return geometry;
}

// Pull the edges of a divided cube inward while keeping its six outer
// planes at the original bounds. The same boxes continue to stop jumps.
export function createCanopyVolume() {
  const geometry = new THREE.BoxGeometry(1, 1, 1, 4, 4, 4);
  const positions = geometry.attributes.position;
  const p = new THREE.Vector3();
  const inner = new THREE.Vector3();
  for (let i = 0; i < positions.count; i++) {
    p.fromBufferAttribute(positions, i);
    inner.copy(p).clampScalar(-0.116, 0.116);
    p.sub(inner).normalize().multiplyScalar(0.384).add(inner);
    // Skew the shoulders so neighboring leaf masses sit at different angles.
    p.x += (0.5 - Math.abs(p.x)) * (p.y * 0.29 + p.z * 0.1);
    p.z -= (0.5 - Math.abs(p.z)) * (p.y * 0.24 - p.x * 0.15);
    positions.setXYZ(i, p.x, p.y, p.z);
  }
  geometry.computeVertexNormals();
  return paintLeaves(geometry, 0.064);
}

// Small faceted sprays break up the edges of the larger crown volumes.
export function createLeafSpray() {
  const geometry = new THREE.IcosahedronGeometry(0.5);
  const positions = geometry.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    const y = positions.getY(i);
    const z = positions.getZ(i);
    positions.setXYZ(i, x + z * 0.11, y + x * x * 0.28, z - y * 0.14);
  }
  geometry.computeVertexNormals();
  return paintLeaves(geometry, 0.065);
}

export function makeCanopyPen(crownCount, foliageMaterial) {
  const detail = new THREE.InstancedMesh(
    createLeafSpray(),
    foliageMaterial,
    crownCount * 91,
  );
  detail.name = "Outer foliage sprays";
  detail.castShadow = true;
  detail.receiveShadow = true;
  const branches = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.28, 0.5, 1, 5),
    new THREE.MeshStandardMaterial({ roughness: 1 }),
    crownCount * 3,
  );
  branches.name = "Forks beneath the crowns";
  branches.castShadow = true;
  branches.receiveShadow = true;
  let leafCount = 0;
  let branchCount = 0;
  const node = new THREE.Object3D();
  const axis = new THREE.Vector3(0, 1, 0);
  const direction = new THREE.Vector3();
  const center = new THREE.Vector3();
  const color = new THREE.Color();
  const bark = new THREE.Color("#6a4b34");

  return {
    // The small decorative tips sit above the base of the collision box.
    sprays(lobe, heading, rand, tint, light) {
      const { x, y, z } = lobe.scale;
      const phase = rand() * Math.PI * 2;
      const cosine = Math.cos(heading);
      const sine = Math.sin(heading);
      for (let i = 0; i < 7; i++) {
        const angle = phase + i * 2.4;
        const height = (i / 6) * 1.3 - 0.57;
        const ring = Math.sqrt(1 - height * height) * (0.405 + rand() * 0.041);
        const dx = Math.cos(angle) * x * ring;
        const dz = Math.sin(angle) * z * ring;
        node.position.set(
          lobe.position.x + dx * cosine + dz * sine,
          lobe.position.y + y * (height * 0.45),
          lobe.position.z - dx * sine + dz * cosine,
        );
        node.rotation.set(0, heading + Math.sin(angle * 1.71) * 0.5, 0);
        const spread = 0.21 + rand() * 0.12;
        node.scale.set(x * spread, y * (0.23 + rand() * 0.14), z * spread);
        node.updateMatrix();
        detail.setMatrixAt(leafCount, node.matrix);
        color
          .copy(tint)
          .lerp(light, rand() * 0.53)
          .multiplyScalar(1.03 + height * 0.27);
        detail.setColorAt(leafCount, color);
        leafCount++;
      }
    },
    fork(from, to, width, variation) {
      direction.subVectors(to, from);
      const length = direction.length();
      center.copy(from).lerp(to, 0.5);
      node.position.copy(center);
      node.quaternion.setFromUnitVectors(axis, direction.normalize());
      node.scale.set(width, length, width);
      node.updateMatrix();
      branches.setMatrixAt(branchCount, node.matrix);
      branches.setColorAt(
        branchCount,
        color.copy(bark).multiplyScalar(variation),
      );
      branchCount++;
    },
    addTo(root) {
      if (leafCount) {
        detail.count = leafCount;
        detail.computeBoundingSphere();
        root.add(detail);
      }
      if (branchCount) {
        branches.count = branchCount;
        branches.computeBoundingSphere();
        root.add(branches);
      }
    },
    get drawCalls() {
      return Number(leafCount > 0) + Number(branchCount > 0);
    },
  };
}
