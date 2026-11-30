import * as THREE from "three";

const presets = {
  day: {
    top: "#a7c8da",
    horizon: "#e4e3d6",
    fog: "#d6ddda",
    sun: "#fff0d7",
    intensity: 3.2,
    ambient: 2.5,
    exposure: 1.1,
    position: [-220, 380, -170],
    label: "Afternoon",
  },
  golden: {
    top: "#a9bccd",
    horizon: "#eee1cd",
    fog: "#dedbd1",
    sun: "#fff0d7",
    intensity: 3.2,
    ambient: 2.5,
    exposure: 1.12,
    position: [-250, 240, -210],
    label: "Golden hour",
  },
  night: {
    top: "#141a31",
    horizon: "#645773",
    fog: "#4b485d",
    sun: "#b7c5ff",
    intensity: 0.65,
    ambient: 1.15,
    exposure: 0.95,
    position: [100, 220, -150],
    label: "Blue hour",
  },
};
export function createAtmosphere(scene, renderer) {
  const uniforms = {
    top: { value: new THREE.Color() },
    bottom: { value: new THREE.Color() },
  };
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(2000, 32, 16),
    new THREE.ShaderMaterial({
      uniforms,
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader:
        "varying vec3 vPosition; void main(){vPosition=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
      fragmentShader:
        "varying vec3 vPosition;uniform vec3 top;uniform vec3 bottom;void main(){float h=smoothstep(-0.06,0.6,normalize(vPosition).y);gl_FragColor=vec4(mix(bottom,top,h),1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}",
    }),
  );
  scene.add(sky);
  const ambient = new THREE.HemisphereLight("#fff0dc", "#8c8b74", 2.1);
  const sun = new THREE.DirectionalLight("#ffddb1", 3.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    left: -200,
    right: 200,
    top: 210,
    bottom: -210,
    near: 1,
    far: 1000,
  });
  sun.shadow.bias = -0.00035;
  sun.shadow.normalBias = 0.15;
  scene.add(ambient, sun, sun.target);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(6000, 6000),
    new THREE.MeshStandardMaterial({ color: "#b8baaa", roughness: 1 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.13;
  ground.receiveShadow = true;
  scene.add(ground);
  scene.fog = new THREE.Fog("#ddcfbc", 230, 650);
  let current = "golden";
  const apply = (name) => {
    current = name;
    const p = presets[name];
    uniforms.top.value.set(p.top);
    uniforms.bottom.value.set(p.horizon);
    scene.fog.color.set(p.fog);
    sun.color.set(p.sun);
    sun.intensity = p.intensity;
    sun.position.fromArray(p.position);
    sun.target.position.set(10, 0, 45);
    ambient.intensity = p.ambient;
    renderer.toneMappingExposure = p.exposure;
    return p.label;
  };
  apply(current);
  return {
    apply,
    get current() {
      return current;
    },
  };
}
