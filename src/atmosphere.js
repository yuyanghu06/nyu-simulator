import * as THREE from "three";
import {
  campusSun,
  fullDayElevation,
  twilightElevation,
} from "./campus-sun.js";

const palettes = {
  day: {
    top: "#a7c8da",
    horizon: "#e4e3d6",
    fog: "#d6ddda",
    directColor: "#fff0d7",
    directIntensity: 3.2,
    ambientSky: "#fff0dc",
    ambientGround: "#8c8b74",
    ambientIntensity: 2.5,
    exposure: 1.1,
  },
  dusk: {
    top: "#526a91",
    horizon: "#d59f89",
    fog: "#a88c8d",
    directColor: "#ffbd82",
    directIntensity: 1.1,
    ambientSky: "#c6bfd4",
    ambientGround: "#86757a",
    ambientIntensity: 1.38,
    exposure: 1,
  },
  night: {
    top: "#080f25",
    horizon: "#182440",
    fog: "#1c263f",
    directColor: "#b7c9ff",
    directIntensity: 0.32,
    ambientSky: "#afc3fa",
    ambientGround: "#746c83",
    ambientIntensity: 0.73,
    exposure: 0.94,
  },
};

const horizonBlendElevation = 0.4;
const refreshInterval = 30_000;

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
  const ambient = new THREE.HemisphereLight();
  const sun = new THREE.DirectionalLight();
  sun.castShadow = true;
  sun.target.position.set(10, 0, 45);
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
  const fog = new THREE.Fog(palettes.day.fog, 230, 650);
  scene.fog = fog;

  const moonDirection = new THREE.Vector3(90, 220, -195).normalize();
  const direction = new THREE.Vector3();
  const blendColor = new THREE.Color();
  let lastUpdate = -Infinity;
  let lastPhase;
  let lastLightsOn;

  function update(date = new Date()) {
    const state = campusSun(date);
    const { elevation, azimuth, phase, lightsOn } = state;
    const time = date.getTime();
    if (phase === lastPhase && lightsOn === lastLightsOn) {
      if (phase === "night") return state;
      if (time >= lastUpdate && time - lastUpdate < refreshInterval)
        return state;
    }
    lastPhase = phase;
    lastLightsOn = lightsOn;
    lastUpdate = time;

    const aboveHorizon = elevation >= horizonBlendElevation;
    const from = aboveHorizon ? palettes.dusk : palettes.night;
    const to = aboveHorizon ? palettes.day : palettes.dusk;
    const blend = aboveHorizon
      ? THREE.MathUtils.smoothstep(
          elevation,
          horizonBlendElevation,
          fullDayElevation,
        )
      : THREE.MathUtils.smoothstep(
          elevation,
          twilightElevation,
          horizonBlendElevation,
        );
    function color(target, key) {
      target.set(from[key]).lerp(blendColor.set(to[key]), blend);
    }
    function level(key) {
      return THREE.MathUtils.lerp(from[key], to[key], blend);
    }
    color(uniforms.top.value, "top");
    color(uniforms.bottom.value, "horizon");
    color(fog.color, "fog");
    color(sun.color, "directColor");
    color(ambient.color, "ambientSky");
    color(ambient.groundColor, "ambientGround");
    sun.intensity = level("directIntensity");
    ambient.intensity = level("ambientIntensity");
    renderer.toneMappingExposure = level("exposure");

    // The map has east at +X and north at -Z. Below the horizon, blend into
    // a fixed cool fill so the campus remains visible after dark.
    const height = THREE.MathUtils.degToRad(Math.max(0, elevation));
    const heading = THREE.MathUtils.degToRad(azimuth);
    const horizontal = Math.cos(height);
    direction
      .set(
        Math.sin(heading) * horizontal,
        Math.sin(height),
        -Math.cos(heading) * horizontal,
      )
      .lerp(moonDirection, aboveHorizon ? 0 : 1 - blend)
      .normalize()
      .multiplyScalar(480)
      .add(sun.target.position);
    if (sun.position.distanceToSquared(direction) > 0.000001) {
      sun.position.copy(direction);
      renderer.shadowMap.needsUpdate = true;
    }
    return state;
  }

  update();
  return { update };
}
