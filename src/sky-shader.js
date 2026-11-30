export const skyVertexShader = /* glsl */ `
  varying vec3 skyDirection;

  void main() {
    skyDirection = position;
    // Follow the camera without rotating with it, and stay behind the map.
    vec3 viewPosition = mat3(viewMatrix) * position;
    gl_Position = projectionMatrix * vec4(viewPosition, 1.0);
    gl_Position.z = gl_Position.w;
  }
`;

export const skyFragmentShader = /* glsl */ `
  varying vec3 skyDirection;
  uniform vec3 zenith;
  uniform vec3 horizon;
  uniform vec3 cloudLight;
  uniform vec3 cloudShade;
  uniform vec3 sunColor;
  uniform vec3 solarDirection;
  uniform float solarGlow;
  uniform float overcast;
  uniform float time;

  float cloudHash(vec2 cell) {
    vec3 seed = fract(vec3(cell, cell.x - cell.y) * vec3(0.1031, 0.1137, 0.1379));
    seed += dot(seed, seed.zxy + 19.19);
    return fract((seed.x + seed.y) * seed.z);
  }

  float cloudNoise(vec2 point) {
    vec2 cell = floor(point);
    vec2 fraction = fract(point);
    vec2 weight = fraction * fraction * (3.0 - 2.0 * fraction);
    float lower = mix(cloudHash(cell), cloudHash(cell + vec2(1.0, 0.0)), weight.x);
    float upper = mix(
      cloudHash(cell + vec2(0.0, 1.0)), cloudHash(cell + vec2(1.0)), weight.x
    );
    return mix(lower, upper, weight.y);
  }

  float cloudField(vec2 point) {
    // Each pass adds smaller forms turned away from the underlying grid.
    mat2 octave = mat2(1.65, 1.23, -1.23, 1.65);
    float volume = 0.52 * cloudNoise(point);
    point = octave * point + vec2(5.4, -2.1);
    volume += 0.26 * cloudNoise(point);
    point = octave * point + vec2(3.1, 6.2);
    volume += 0.14 * cloudNoise(point);
    return volume + 0.08 * cloudNoise(octave * point);
  }

  void main() {
    vec3 view = normalize(skyDirection);
    float rise = max(0.0, view.y);
    float blue = 1.0 - exp(-4.6 * rise);
    vec3 color = mix(horizon, zenith, blue);
    float towardSun = max(dot(view, solarDirection), 0.0);
    float core = smoothstep(0.99975, 0.99995, towardSun);
    float glow = solarGlow * (
      0.24 * pow(towardSun, 6.0) + 0.42 * pow(towardSun, 70.0) + 0.38 * core
    );
    color = mix(color, sunColor, glow);

    if (rise > 0.018) {
      // Perspective flattens the layers near the skyline. The two winds carry
      // the high streaks and lower banks across the park at different speeds.
      vec2 highPoint = view.xz / (rise + 0.24) + cameraPosition.xz / 3700.0;
      highPoint = mat2(0.91, -0.42, 0.42, 0.91) * highPoint;
      highPoint = highPoint * vec2(1.2, 2.9) + vec2(-14.1, 22.8);
      highPoint += vec2(0.012, -0.004) * time;
      float highCloud = smoothstep(0.49, 0.75, cloudField(highPoint));
      float highHaze = smoothstep(0.03, 0.26, rise);
      color = mix(color, cloudLight, highCloud * highHaze * 0.24);

      vec2 bankPoint = view.xz / (rise + 0.23) + cameraPosition.xz / 1500.0;
      bankPoint = bankPoint * vec2(1.83, 1.68) + vec2(8.3, -13.7);
      bankPoint += vec2(0.028, 0.010) * time;
      float mass = cloudField(bankPoint);
      float cloudBase = mix(0.515, 0.29, overcast);
      float bank = smoothstep(cloudBase, cloudBase + 0.052 + overcast * 0.14, mass);
      float body = smoothstep(0.54, 0.76, mass);
      vec2 sunSide = solarDirection.xz * 0.30;
      float rim = smoothstep(0.015, 0.14, mass - cloudField(bankPoint + sunSide));
      float shade = clamp(
        0.93 - 0.56 * body + 0.32 * rim - overcast * 0.18, 0.0, 1.0
      );
      vec3 bankColor = mix(cloudShade, cloudLight, shade);
      bankColor = mix(bankColor, sunColor, solarGlow * rim * towardSun * 0.22);
      float bankHaze = smoothstep(0.018, 0.18, rise);
      color = mix(color, bankColor, bank * bankHaze);
    }

    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`;
