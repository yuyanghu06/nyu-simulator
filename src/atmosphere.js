import * as THREE from "three";
import { campusSun, twilightElevation } from "./campus-sun.js";
import { skyFragmentShader, skyVertexShader } from "./sky-shader.js";

const palettes = {
  day: {
    zenith: "#3c88bc",
    horizon: "#bad3dc",
    cloudLight: "#fffaf1",
    cloudShade: "#a4bdd0",
    sunColor: "#fff1cf",
    solarGlow: 0.62,
    haze: 0.00265,
    directColor: "#fff0d9",
    directIntensity: 3.05,
    ambientSky: "#dce9ff",
    ambientGround: "#aaa084",
    ambientIntensity: 1.68,
    exposure: 1.11,
  },
  golden: {
    zenith: "#588dbb",
    horizon: "#d8d0c3",
    cloudLight: "#ffeed8",
    cloudShade: "#9caec5",
    sunColor: "#ffcb85",
    solarGlow: 0.81,
    haze: 0.0028,
    directColor: "#ffce99",
    directIntensity: 3.18,
    ambientSky: "#c7d8f7",
    ambientGround: "#a29783",
    ambientIntensity: 1.62,
    exposure: 1.12,
  },
  dusk: {
    zenith: "#4c6d9e",
    horizon: "#b8a29e",
    cloudLight: "#ffd7b9",
    cloudShade: "#8188a6",
    sunColor: "#ffc181",
    solarGlow: 0.85,
    haze: 0.0032,
    directColor: "#ffbd82",
    directIntensity: 1.1,
    ambientSky: "#c6cce4",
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

const weatherProfiles = {
  clear: { cover: 0, sunlight: 1, haze: 1 },
  cloudy: { cover: 0.71, sunlight: 0.43, haze: 1.12 },
  fog: { cover: 0.78, sunlight: 0.25, haze: 3.9 },
  rain: { cover: 0.92, sunlight: 0.21, haze: 1.52 },
  snow: { cover: 0.83, sunlight: 0.31, haze: 1.41 },
};

const horizonBlendElevation = 0.4;
const goldenLightElevation = 9;
const clearDayElevation = 25;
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
    overcast: { value: 0 },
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
  const dayOvercast = new THREE.Color("#aab9c7");
  const nightOvercast = new THREE.Color("#324058");
  const weatherColor = new THREE.Color();
  const waterLight = {
    skyZenith: uniforms.zenith,
    skyHorizon: uniforms.horizon,
    sunColor: uniforms.sunColor,
    sunDirection: uniforms.solarDirection,
    sunGlow: uniforms.solarGlow,
    daylight: { value: 1 },
  };
  let weather = weatherProfiles.clear;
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
    let from = palettes.night;
    let to = palettes.dusk;
    let bottom = twilightElevation;
    let top = horizonBlendElevation;
    if (elevation >= goldenLightElevation) {
      from = palettes.golden;
      to = palettes.day;
      bottom = goldenLightElevation;
      top = clearDayElevation;
    } else if (aboveHorizon) {
      from = palettes.dusk;
      to = palettes.golden;
      bottom = horizonBlendElevation;
      top = goldenLightElevation;
    }
    const blend = THREE.MathUtils.smoothstep(elevation, bottom, top);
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
    const daylight = THREE.MathUtils.smoothstep(
      elevation,
      twilightElevation,
      goldenLightElevation,
    );
    const { cover, sunlight, haze } = weather;
    weatherColor.copy(nightOvercast).lerp(dayOvercast, daylight);
    uniforms.zenith.value.lerp(weatherColor, cover);
    uniforms.horizon.value.lerp(weatherColor, cover * 0.54);
    uniforms.cloudLight.value.lerp(weatherColor, cover * 0.54);
    uniforms.cloudShade.value.lerp(weatherColor, cover * 0.31);
    uniforms.overcast.value = cover;
    uniforms.solarGlow.value = level("solarGlow") * sunlight;
    waterLight.daylight.value = daylight;
    fog.density = level("haze") * haze;
    color(sun.color, "directColor");
    color(ambient.color, "ambientSky");
    color(ambient.groundColor, "ambientGround");
    sun.intensity =
      level("directIntensity") * THREE.MathUtils.lerp(1, sunlight, daylight);
    ambient.intensity =
      level("ambientIntensity") * (1 + cover * daylight * 0.12);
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
    waterLight,
    setWeather(condition) {
      const profile = weatherProfiles[condition];
      if (weather === profile) return;
      weather = profile;
      // Change the sky even if the clock still reports the same night phase.
      lastPhase = undefined;
    },
    animate(elapsed) {
      uniforms.time.value = elapsed;
    },
  };
}
