import * as THREE from "three";

// Original tree locations and trunks come from the NYU map. Only the simplified
// crown meshes are exchanged for clusters of individual, cutout leaves.
function random(seed) {
  let n = seed;
  return () => {
    n = Math.imul(n ^ (n >>> 15), 1 | n);
    n ^= n + Math.imul(n ^ (n >>> 7), 61 | n);
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
  };
}

function leafTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d");
  const rand = random(1979);
  ctx.lineCap = "round";
  // Branchlets are drawn first so they stay visible between small leaf groups.
  for (let twig = 0; twig < 24; twig++) {
    const angle = rand() * Math.PI * 2;
    const reach = 110 + rand() * 125;
    const x = 256 + Math.cos(angle) * reach;
    const y = 256 + Math.sin(angle) * reach;
    ctx.strokeStyle = "#6f7650";
    ctx.lineWidth = 1.8 + rand();
    ctx.beginPath();
    ctx.moveTo(256, 280);
    ctx.quadraticCurveTo((x + 256) / 2, y + 24, x, y);
    ctx.stroke();
    for (let leaf = 0; leaf < 40; leaf++) {
      const along = 0.15 + rand() * 0.9;
      const spread = 10 + (1 - along) * 32;
      const lx = 256 + (x - 256) * along + (rand() - 0.5) * spread * 2;
      const ly = 280 + (y - 280) * along + (rand() - 0.5) * spread * 2;
      const length = 9 + rand() * 13;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(angle + (rand() - 0.5) * 2.8);
      const tone = 112 + Math.floor(rand() * 65);
      ctx.fillStyle = `rgb(${tone - 13},${tone + 24},${Math.floor(tone * 0.55)})`;
      // Pointed leaves, rather than circles, keep a leafy edge on every card.
      ctx.beginPath();
      ctx.moveTo(-length, 0);
      ctx.bezierCurveTo(
        -length * 0.35,
        -length * 0.56,
        length * 0.5,
        -length * 0.45,
        length,
        0,
      );
      ctx.bezierCurveTo(
        length * 0.42,
        length * 0.5,
        -length * 0.4,
        length * 0.42,
        -length,
        0,
      );
      ctx.fill();
      ctx.restore();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function enhanceParkFoliage(treeRoot, { merged = false } = {}) {
  treeRoot.updateMatrixWorld(true);
  const crowns = [];
  treeRoot.traverse((mesh) => {
    if (!mesh.isMesh || mesh.isInstancedMesh) return;
    if (merged) {
      if (!/^Park_vegetation_leaf/.test(mesh.name)) return;
      // Each source tree crown was baked as 240 non-indexed vertices. Recover
      // those original crowns from the merged GLB; its retained index buffer
      // identifies which trees are inside the loaded campus rectangle.
      const positions = mesh.geometry.attributes.position;
      const active = new Set();
      const indices = mesh.geometry.index;
      if (indices)
        for (let i = 0; i < indices.count; i++)
          active.add(Math.floor(indices.getX(i) / 240));
      const point = new THREE.Vector3();
      for (let start = 0; start < positions.count; start += 240) {
        if (indices && !active.has(start / 240)) continue;
        const box = new THREE.Box3();
        for (let i = start; i < Math.min(start + 240, positions.count); i++) {
          box.expandByPoint(
            point
              .fromBufferAttribute(positions, i)
              .applyMatrix4(mesh.matrixWorld),
          );
        }
        crowns.push({
          center: box.getCenter(new THREE.Vector3()),
          size: box.getSize(new THREE.Vector3()),
        });
      }
      mesh.visible = false;
      mesh.castShadow = false;
      return;
    }
    const material = Array.isArray(mesh.material)
      ? mesh.material[0]
      : mesh.material;
    const color = material?.color;
    if (!color || color.g <= color.r * 1.08 || color.g <= color.b * 1.15)
      return;
    const box = new THREE.Box3().setFromObject(mesh);
    const size = box.getSize(new THREE.Vector3());
    if (size.x < 2 || size.z < 2 || size.y < 2) return;
    crowns.push({ center: box.getCenter(new THREE.Vector3()), size });
    mesh.visible = false;
    mesh.castShadow = false;
  });
  return createLeafCanopies(crowns, { mature: !merged });
}

// Explicit crown positions also let small courtyard trees share the same leaf
// treatment without enlarging them to the mature park-tree dimensions.
export function createLeafCanopies(crowns, { mature = false } = {}) {
  const cardsPerCrown = 128;
  const texture = leafTexture();
  const material = new THREE.MeshStandardMaterial({
    map: texture,
    alphaTest: 0.45,
    side: THREE.DoubleSide,
    roughness: 1,
    metalness: 0,
  });
  const leaves = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1),
    material,
    crowns.length * cardsPerCrown,
  );
  leaves.name = "Layered broadleaf canopies";
  leaves.castShadow = true;
  leaves.receiveShadow = true;
  leaves.customDepthMaterial = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    map: texture,
    alphaTest: 0.45,
    side: THREE.DoubleSide,
  });
  const dummy = new THREE.Object3D();
  const palette = ["#efffdf", "#d4efb5", "#d9eab9", "#c3dca4", "#f3edc7"].map(
    (c) => new THREE.Color(c),
  );
  let index = 0;
  for (let tree = 0; tree < crowns.length; tree++) {
    const entry = crowns[tree];
    const center = entry.center.isVector3
      ? entry.center
      : new THREE.Vector3().fromArray(entry.center);
    const size = entry.size.isVector3
      ? entry.size
      : new THREE.Vector3().fromArray(entry.size);
    const rand = random(tree * 479 + 1731);
    // Mature original park crowns retain their natural dimensions, while the
    // smaller supplemental trees keep their own existing proportions.
    const crownWidth = mature
      ? Math.max(8, Math.min(13, size.x * 1.06))
      : size.x;
    const crownDepth = mature
      ? Math.max(8, Math.min(13, size.z * 1.06))
      : size.z;
    for (let i = 0; i < cardsPerCrown; i++) {
      // A full crown with many overlapping leaf clusters, edge gaps and an
      // uneven silhouette. Three-dimensional cards remain leafy from the ground.
      const theta = i * 2.399963 + rand() * 0.9;
      const v = 1 - (2 * (i + 0.5)) / cardsPerCrown;
      const horizontal = Math.sqrt(1 - v * v);
      const radial = 0.52 + rand() * 0.35;
      dummy.position.set(
        center.x + Math.cos(theta) * horizontal * crownWidth * radial * 0.5,
        center.y + v * size.y * 0.42 + (rand() - 0.5) * 0.6,
        center.z + Math.sin(theta) * horizontal * crownDepth * radial * 0.5,
      );
      dummy.rotation.set(
        (rand() - 0.5) * 1.1,
        -theta + Math.PI / 2,
        (rand() - 0.5) * 1.1,
      );
      const span = Math.min(crownWidth, crownDepth) * (0.48 + rand() * 0.24);
      dummy.scale.set(span * (0.85 + rand() * 0.35), span, 1);
      dummy.updateMatrix();
      leaves.setMatrixAt(index, dummy.matrix);
      leaves.setColorAt(index, palette[Math.floor(rand() * palette.length)]);
      index++;
    }
  }
  leaves.instanceMatrix.needsUpdate = true;
  if (leaves.instanceColor) leaves.instanceColor.needsUpdate = true;
  leaves.computeBoundingBox();
  leaves.computeBoundingSphere();
  const root = new THREE.Group();
  root.name = "Leafy Washington Square trees";
  root.add(leaves);
  root.userData = {
    treeCount: crowns.length,
    leafCards: index,
    foliageDrawCalls: 1,
  };
  return root;
}
