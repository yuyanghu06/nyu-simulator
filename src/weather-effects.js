import * as THREE from "three";

const rainCount = 980;
const snowCount = 610;

const vertexShader = /* glsl */ `
  attribute vec4 particle;
  uniform float weatherTime;
  uniform bool rain;
  varying vec2 shape;
  varying float coverage;

  void main() {
    // Recycle the particles near the camera, but keep their movement anchored
    // to the campus so they pass by when the player walks and turns.
    vec3 volume = vec3(29.0, 16.0, 29.0);
    vec3 anchor = modelMatrix[3].xyz + vec3(0.0, 1.8, 0.0);
    vec3 fall = rain ? vec3(1.6, -10.5, 0.65) : vec3(0.30, -0.91, 0.14);
    fall *= mix(0.78, 1.22, particle.w);
    vec3 drift = fall * weatherTime;
    if (!rain) {
      float flutter = weatherTime * mix(0.68, 1.25, particle.w);
      drift.x += sin(flutter + particle.x * 19.0) * 0.47;
      drift.z += cos(flutter + particle.y * 23.0) * 0.32;
    }
    vec3 offset = mod(particle.xyz * volume + drift - anchor, volume) - volume * 0.5;
    vec3 center = (viewMatrix * vec4(anchor + offset, 1.0)).xyz;

    vec3 edge = smoothstep(vec3(0.34), vec3(0.5), abs(offset / volume));
    coverage = (1.0 - max(max(edge.x, edge.y), edge.z)) *
      smoothstep(0.65, 2.5, -center.z) * mix(0.56, 1.0, particle.w);
    shape = position.xy;
    if (rain) {
      vec2 falling = (mat3(viewMatrix) * fall).xy + vec2(0.0, -0.001);
      vec2 along = normalize(falling);
      vec2 across = vec2(along.y, -along.x);
      float streak = mix(0.14, 0.29, particle.w) * min(1.0, length(falling) / 5.0);
      center.xy += across * shape.x * 0.014 + along * shape.y * streak;
    } else {
      center.xy += shape * mix(0.028, 0.071, particle.w);
    }
    gl_Position = projectionMatrix * vec4(center, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform bool rain;
  uniform vec3 rainColor;
  uniform vec3 snowColor;
  varying vec2 shape;
  varying float coverage;

  void main() {
    float alpha;
    if (rain) {
      float line = 1.0 - smoothstep(0.12, 1.0, abs(shape.x));
      float tip = smoothstep(-1.0, -0.22, shape.y) *
        (1.0 - smoothstep(0.42, 1.0, shape.y));
      alpha = 0.54 * line * tip;
    } else {
      float radius = length(shape);
      alpha = 0.87 * (1.0 - smoothstep(0.20, 1.0, radius));
    }
    gl_FragColor = vec4(rain ? rainColor : snowColor, alpha * coverage);
    #include <colorspace_fragment>
  }
`;

function createParticles() {
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(
      [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0],
      3,
    ),
  );
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  const seeds = new Float32Array(rainCount * 4);
  let state = 17821;
  for (let i = 0; i < seeds.length; i++) {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    seeds[i] = state / 4294967296;
  }
  geometry.setAttribute(
    "particle",
    new THREE.InstancedBufferAttribute(seeds, 4),
  );
  geometry.instanceCount = 0;
  return geometry;
}

export function createPrecipitation(camera) {
  const geometry = createParticles();
  const uniforms = {
    weatherTime: { value: 0 },
    rain: { value: false },
    rainColor: { value: new THREE.Color("#c9e1f0") },
    snowColor: { value: new THREE.Color("#f3faff") },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  const root = new THREE.Mesh(geometry, material);
  root.name = "Campus rain and snow";
  root.visible = false;
  root.frustumCulled = false;

  return {
    root,
    setCondition(condition) {
      const rain = condition === "rain";
      uniforms.rain.value = rain;
      geometry.instanceCount = rain
        ? rainCount
        : condition === "snow"
          ? snowCount
          : 0;
    },
    update(elapsed, motionAllowed) {
      root.visible = motionAllowed && geometry.instanceCount > 0;
      if (!root.visible) return;
      uniforms.weatherTime.value = elapsed;
      camera.getWorldPosition(root.position);
    },
  };
}
