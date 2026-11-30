import * as THREE from "three";

export function grassBlade(height, thickness, bend) {
  const geometry = new THREE.BufferGeometry();
  const v = [
    -thickness,
    0,
    0,
    thickness,
    0,
    0,
    -thickness * 0.67,
    height * 0.55,
    bend * 0.29,
    thickness * 0.67,
    height * 0.55,
    bend * 0.29,
    0,
    height,
    bend,
  ];
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
  geometry.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]);
  geometry.computeVertexNormals();
  return geometry;
}
