import * as THREE from "three";

export function createFifthAvenueSidewalk(groundMeshes) {
  const sidewalk = groundMeshes.find(
    (mesh) => mesh.name === "Mapped_walk_surface",
  );
  const angle = Math.atan(0.555);
  const northX = Math.sin(angle);
  const northZ = -Math.cos(angle);
  function point(along, across) {
    return [
      81.13 + along * northX - across * northZ,
      0.158,
      -160.42 + along * northZ + across * northX,
    ];
  }

  // Fill behind the east curb, below the existing sidewalk. These measured
  // ends stay inside the block and out of its two mapped street crossings.
  const a = point(8.5, 6.1);
  const b = point(27.8, 6.1);
  const c = point(27.8, 17.65);
  const d = point(8.5, 17.45);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute([...a, ...c, ...b, ...a, ...d, ...c], 3),
  );
  geometry.computeVertexNormals();
  const pavement = new THREE.Mesh(geometry, sidewalk.material);
  pavement.name = sidewalk.name;
  const root = new THREE.Group();
  root.add(pavement);
  return root;
}
