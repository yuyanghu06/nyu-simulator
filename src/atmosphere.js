import * as THREE from "three";
import {
  campusSun,
  fullDayElevation,
  twilightElevation,
} from "./campus-sun.js";
import { skyFragmentShader, skyVertexShader } from "./sky-shader.js";

const palettes = {
  day: {
    zenith: "#7296b5",
    horizon: "#c7d7d9",
    cloudLight: "#fcf8ee",
    cloudShade: "#91a6ba",
    sunColor: "#ffefcc",
    solarGlow: 0.62,
    haze: 0.0034,
    directColor: "#fff0d7",
    directIntensity: 2.55,
    ambientSky: "#eef1ef",
    ambientGround: "#a19b80",
    ambientIntensity: 2.45,
    exposure: 1.07,
  },
  dusk: {
    zenith: "#566c95",
    horizon: "#bc9c9b",
    cloudLight: "#f6c8b3",
    cloudShade: "#777991",
    sunColor: "#ffc284",
    solarGlow: 0.8,
    haze: 0.0035,
    directColor: "#ffbd82",
    directIntensity: 1.1,
    ambientSky: "#c6bfd4",
    ambientGround: "#86757a",
    ambientIntensity: 1.38,
    exposure: 1,
  },
  night: {
    zenith: "#10182e",
    horizon: "#27334c",
    cloudLight: "#526080",
    cloudShade: "#252e48",
    sunColor: "#ffc284",
    solarGlow: 0,
    haze: 0.0029,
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
  const fog = new THREE.FogExp2(palettes.day.horizon, palettes.day.haze);
  scene.fog = fog;
  const uniforms = {
    zenith: { value: new THREE.Color() },
    horizon: { value: fog.color },
    cloudLight: { value: new THREE.Color() },
    cloudShade: { value: new THREE.Color() },
    sunColor: { value: new THREE.Color() },
    solarDirection: { value: new THREE.Vector3() },
    solarGlow: { value: 0 },
    time: { value: 0 },
  };
  const sky = new THREE.Mesh(
    new THREE.BoxGeometry(2, 2, 2),
    new THREE.ShaderMaterial({
      uniforms,
      side: THREE.BackSide,
      depthWrite: false,
      toneMapped: false,
      vertexShader: skyVertexShader,
      fragmentShader: skyFragmentShader,
    }),
  );
  sky.frustumCulled = false;
  sky.renderOrder = 1000;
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
    color(uniforms.zenith.value, "zenith");
    color(uniforms.horizon.value, "horizon");
    color(uniforms.cloudLight.value, "cloudLight");
    color(uniforms.cloudShade.value, "cloudShade");
    color(uniforms.sunColor.value, "sunColor");
    uniforms.solarGlow.value = level("solarGlow");
    fog.density = level("haze");
    color(sun.color, "directColor");
    color(ambient.color, "ambientSky");
    color(ambient.groundColor, "ambientGround");
    sun.intensity = level("directIntensity");
    ambient.intensity = level("ambientIntensity");
    renderer.toneMappingExposure = level("exposure");

    // The map has east at +X and north at -Z. Below the horizon, blend into
    // a fixed cool fill so the campus remains visible after dark.
    const heading = THREE.MathUtils.degToRad(azimuth);
    const skyHeight = THREE.MathUtils.degToRad(elevation);
    uniforms.solarDirection.value.set(
      Math.sin(heading) * Math.cos(skyHeight),
      Math.sin(skyHeight),
      -Math.cos(heading) * Math.cos(skyHeight),
    );
    const height = Math.max(0, skyHeight);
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
  return {
    update,
    animate(elapsed) {
      uniforms.time.value = elapsed;
    },
  };
}
