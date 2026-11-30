import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import {
  FOUNTAIN_NOZZLE_RADIUS,
  FOUNTAIN_OUTER_JETS,
} from "./fountain-stone.js";

const fullCircle = Math.PI * 2;
const impactRadius = 3.28;

function createPool(time, light) {
  const pool = new THREE.Mesh(
    new THREE.CircleGeometry(9.14, 160),
    new THREE.ShaderMaterial({
      uniforms: {
        time,
        ...light,
        jetCount: { value: FOUNTAIN_OUTER_JETS },
        impactRadius: { value: impactRadius },
      },
      vertexShader: `
        varying vec2 poolXZ;
        varying vec3 worldPosition;
        void main() {
          poolXZ = vec2(position.x, -position.y);
          worldPosition = (modelMatrix * vec4(position, 1.0)).xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        uniform float time;
        uniform float jetCount;
        uniform float impactRadius;
        uniform vec3 skyZenith;
        uniform vec3 skyHorizon;
        uniform vec3 sunColor;
        uniform vec3 sunDirection;
        uniform float sunGlow;
        uniform float daylight;
        varying vec2 poolXZ;
        varying vec3 worldPosition;
        const float TAU = 6.2831853;
        float waves(vec2 p) {
          p += vec2(
            sin(dot(p, vec2(2.2, 0.7)) + time * 0.4),
            sin(dot(p, vec2(-0.55, 2.8)) - time * 0.32)
          ) * 0.12;
          return sin(dot(p, vec2(12.4, 3.3)) + time * 3.8) * 0.35
            + sin(dot(p, vec2(-6.3, 10.2)) - time * 4.2) * 0.29
            + sin(dot(p, vec2(14.7, -16.1)) + time * 5.5) * 0.13
            + sin(length(p) * 17.0 - time * 8.0) * 0.23;
        }
        void main() {
          float radius = length(poolXZ);
          float angle = atan(poolXZ.y, poolXZ.x);
          float jetAngle = round(angle * jetCount / TAU) * TAU / jetCount;
          vec2 hit = vec2(cos(jetAngle), sin(jetAngle))
            * (impactRadius + sin(jetAngle * 3.0) * 0.19);
          float impact = length(poolXZ - hit);
          float wave = waves(poolXZ);
          vec3 normal = normalize(vec3(
            (wave - waves(poolXZ + vec2(0.048, 0.0))) * 0.17,
            1.0,
            (wave - waves(poolXZ + vec2(0.0, 0.048))) * 0.17
          ));
          vec3 view = normalize(cameraPosition - worldPosition);
          float reflectance = pow(1.0 - max(dot(view, normal), 0.0), 3.0);
          float poolLight = mix(0.25, 1.0, daylight);
          vec3 deep = vec3(0.055, 0.118, 0.136) * poolLight;
          vec3 edge = vec3(0.035, 0.074, 0.079) * poolLight;
          vec3 water = mix(deep, edge, smoothstep(7.9, 9.13, radius));
          float reflectedHeight = max(reflect(-view, normal).y, 0.0);
          vec3 reflectedSky = mix(
            skyHorizon, skyZenith, smoothstep(0.0, 0.63, reflectedHeight)
          );
          water = mix(water, reflectedSky, reflectance * 0.62);
          vec3 halfVector = normalize(view + sunDirection);
          float sparkle = pow(max(dot(normal, halfVector), 0.0), 78.0) * sunGlow;
          float grain = sin(dot(poolXZ, vec2(43.1, -19.1)) + time * 11.0)
            * sin(dot(poolXZ, vec2(-22.5, 47.3)) - time * 13.0);
          float froth = smoothstep(0.0, 0.72, wave + grain * 0.65);
          float splash = exp(-impact * impact * 2.2)
            + exp(-abs(radius - 1.17) * 1.68) * 0.88;
          float ripples = max(sin(impact * 19.0 - time * 10.0), 0.0)
            * exp(-impact * 1.5);
          vec3 glint = vec3(0.69, 0.82, 0.86)
            * (splash * (0.09 + froth * 0.62) + ripples * 0.11);
          vec3 color = water * (1.0 + wave * 0.18) + glint * poolLight;
          gl_FragColor = vec4(color + sunColor * sparkle * 0.65, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }),
  );
  pool.name = "Rippled water and jet impact foam";
  pool.rotation.x = -Math.PI / 2;
  return pool;
}

function createJetThreads() {
  const tubes = [];
  for (let jet = 0; jet < FOUNTAIN_OUTER_JETS; jet++) {
    const angle = (jet * fullCircle) / FOUNTAIN_OUTER_JETS;
    const height = 2.13 + Math.sin(angle * 2 + 0.6) * 0.18;
    const reach = impactRadius + Math.sin(angle * 3) * 0.19;
    const points = Array.from({ length: 19 }, (_, index) => {
      const phase = index / 18;
      const radius = THREE.MathUtils.lerp(FOUNTAIN_NOZZLE_RADIUS, reach, phase);
      return new THREE.Vector3(
        Math.cos(angle) * radius,
        0.06 + 4 * height * phase * (1 - phase),
        Math.sin(angle) * radius,
      );
    });
    tubes.push(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 26, 0.022, 5),
    );
  }
  const geometry = mergeGeometries(tubes);
  for (const tube of tubes) tube.dispose();
  const threads = new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({
      color: "#e1ebec",
      opacity: 0.41,
      transparent: true,
      depthWrite: false,
    }),
  );
  threads.name = "Thin inward perimeter water jets";
  return threads;
}

function createSpray(time) {
  const data = [];
  let seed = 19361;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function addDrops(kind, heading, count) {
    for (let index = 0; index < count; index++) {
      data.push(kind, heading, random(), random());
    }
  }
  addDrops(0, 0, 3100);
  addDrops(1, 0, 870);
  for (let jet = 0; jet < FOUNTAIN_OUTER_JETS; jet++) {
    addDrops(2, (jet * fullCircle) / FOUNTAIN_OUTER_JETS, 88);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.BufferAttribute(new Float32Array((data.length / 4) * 3), 3),
  );
  geometry.setAttribute("flow", new THREE.Float32BufferAttribute(data, 4));
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 3, 0), 10);

  const pixelsPerUnit = { value: 420 };
  const material = new THREE.ShaderMaterial({
    uniforms: {
      time,
      pixelsPerUnit,
      nozzleRadius: { value: FOUNTAIN_NOZZLE_RADIUS },
      impactRadius: { value: impactRadius },
    },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      uniform float time;
      uniform float pixelsPerUnit;
      uniform float nozzleRadius;
      uniform float impactRadius;
      attribute vec4 flow;
      varying float opacity;
      varying float stretch;
      void main() {
        float kind = flow.x;
        float heading = flow.y;
        float seed = flow.z;
        float scatter = flow.w;
        float phase = fract(seed + time * mix(0.49, 0.72, scatter));
        float arch = 4.0 * phase * (1.0 - phase);
        float size;
        vec3 local;
        if (kind < 0.5) {
          float angle = seed * 278.0 + phase * 0.74;
          float radius = (0.045 + scatter * 0.295) * (1.0 + phase * 0.74);
          float height = smoothstep(0.0, 1.0, phase) * mix(4.2, 6.65, scatter);
          local = vec3(cos(angle) * radius, height + 0.205, sin(angle) * radius);
          size = mix(0.086, 0.154, scatter) * (1.0 - 0.33 * phase);
          opacity = 0.83 * (1.0 - smoothstep(0.58, 1.0, phase));
          stretch = 0.76;
        } else if (kind < 1.5) {
          float angle = seed * 451.0 + sin(time * 0.9 + seed * 61.0) * 0.27;
          float radius = 0.16 + (0.30 + scatter * scatter * 1.57) * phase;
          float height = (1.0 - phase) * 0.2 + arch * mix(1.6, 6.1, scatter);
          local = vec3(cos(angle) * radius, height + 0.025, sin(angle) * radius);
          size = 0.026 + scatter * 0.035;
          opacity = 0.29 + 0.12 * scatter * arch;
          stretch = 0.86;
        } else {
          float angle = heading + (scatter - 0.5) * (0.012 + phase * 0.036);
          float end = impactRadius + sin(heading * 3.0) * 0.19;
          float radius = mix(nozzleRadius, end, phase);
          float height = (2.13 + sin(heading * 2.0 + 0.6) * 0.18) * arch;
          height += (scatter - 0.5) * arch * 0.22;
          local = vec3(cos(angle) * radius, height + 0.06, sin(angle) * radius);
          size = mix(0.026, 0.066, scatter);
          opacity = 0.5;
          stretch = 0.96;
        }
        vec4 view = modelViewMatrix * vec4(local, 1.0);
        gl_Position = projectionMatrix * view;
        gl_PointSize = clamp(
          size * pixelsPerUnit * projectionMatrix[1][1] / max(0.25, -view.z),
          1.1, 34.0
        );
      }`,
    fragmentShader: `
      varying float opacity;
      varying float stretch;
      void main() {
        vec2 point = (gl_PointCoord - 0.5) * vec2(1.0 / stretch, 1.0);
        float edge = 1.0 - smoothstep(0.05, 0.49, length(point));
        gl_FragColor = vec4(0.92, 0.97, 1.0, opacity * edge * edge);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const spray = new THREE.Points(geometry, material);
  spray.name = "Central plume, mist and moving drops";
  spray.renderOrder = 1;
  const bufferSize = new THREE.Vector2();
  spray.onBeforeRender = (renderer) => {
    pixelsPerUnit.value = renderer.getDrawingBufferSize(bufferSize).y * 0.5;
  };
  return spray;
}

export function addAnimatedWater(root, time, light) {
  root.add(createPool(time, light), createJetThreads(), createSpray(time));
}
