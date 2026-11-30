import * as THREE from "three";

const treated = new WeakSet();
const bakedWindowModels = new Set([
  "bobst-library",
  "courant-institute",
  "lipton-hall",
  "stern-school-of-business",
]);
let pigment;

// A small repeating sheet of soft strokes. Generate it once, then let texture
// filtering quiet the pattern on far walls.
function pigmentTexture() {
  const size = 64;
  const pixels = new Uint8Array(size * size);
  function wash(columns, rows, seed) {
    const cells = Array.from({ length: columns * rows }, () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    });
    const cell = (x, y) => cells[(y % rows) * columns + (x % columns)];
    return (x, y) => {
      const u = (x * columns) / size;
      const v = (y * rows) / size;
      const a = Math.floor(u);
      const b = Math.floor(v);
      const dx = THREE.MathUtils.smoothstep(u - a, 0, 1);
      const dy = THREE.MathUtils.smoothstep(v - b, 0, 1);
      return THREE.MathUtils.lerp(
        THREE.MathUtils.lerp(cell(a, b), cell(a + 1, b), dx),
        THREE.MathUtils.lerp(cell(a, b + 1), cell(a + 1, b + 1), dx),
        dy,
      );
    };
  }
  const broad = wash(4, 5, 27815);
  const strokes = wash(9, 18, 64189);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      pixels[y * size + x] = 255 * (0.66 * broad(x, y) + 0.34 * strokes(x, y));
    }
  }
  const texture = new THREE.DataTexture(pixels, size, size, THREE.RedFormat);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

const surfaceFinish = /* glsl */ `
  vec3 worldNormal = transformNormalByInverseViewMatrix(nonPerturbedNormal, viewMatrix);
  float wall = 1.0 - smoothstep(0.48, 0.95, abs(worldNormal.y));
  float underside = smoothstep(0.12, 0.98, -worldNormal.y);
  float rise = smoothstep(0.4, 14.0, vBuildingPosition.y);
  float horizontal = dot(vBuildingPosition.xz, vec2(0.94, -0.34));
  float paint = texture2D(buildingPigment, vec2(horizontal, vBuildingPosition.y + 0.12 * horizontal) * 0.074).r;
  float value = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
  float recess = 1.0 - smoothstep(0.035, 0.20, value);

  // Cool the ground story and dark reveals, and warm the more exposed planes.
  // Multiply the existing pigments so the source stone, brick and paint remain distinct.
  vec3 wash = mix(vec3(0.76, 0.79, 0.82), vec3(1.10, 1.055, 0.99), rise);
  wash *= mix(vec3(1.0), vec3(0.76, 0.86, 0.96), 0.42 * recess);
  wash *= 1.0 + (paint - 0.5) * (0.30 - 0.14 * recess);
  diffuseColor.rgb *= mix(vec3(1.025), wash, wall) * mix(vec3(1.0), vec3(0.78, 0.82, 0.88), underside);
`;

const glassPaint = /* glsl */ `
  vec3 paintedGlass(vec3 pigment, vec3 viewNormal) {
    vec3 viewReflection = reflect(-normalize(vViewPosition), viewNormal);
    vec3 reflection = transformDirectionByInverseViewMatrix(viewReflection, viewMatrix);
    float sky = smoothstep(-0.16, 0.34, reflection.y);
    float horizontal = dot(vBuildingPosition.xz, vec2(0.94, -0.34));
    float diagonal = fract(vBuildingPosition.y * 0.17 + horizontal * 0.09);
    float streak = smoothstep(0.20, 0.36, diagonal) * (1.0 - smoothstep(0.48, 0.57, diagonal));

    // Reflected sky shapes read through the existing mullions. The glass
    // still responds to the regular daylight, shadow and night lighting.
    vec3 tint = mix(vec3(0.75, 0.83, 0.96), vec3(1.16, 1.22, 1.28), sky);
    return pigment * tint + vec3(0.043, 0.076, 0.106) * (0.36 + 0.64 * sky) * streak;
  }
`;

const bakedGlassFinish = /* glsl */ `
  // These models store windows and walls in the same geometry. Their baked
  // glazing is blue-green, while even the darker frame and trim colors are warm.
  vec3 pigment = diffuseColor.rgb;
  float blueGreen = min(pigment.g, pigment.b) - pigment.r;
  float glass = smoothstep(0.004, 0.024, blueGreen) * (1.0 - smoothstep(0.24, 0.46, value)) * wall;
  if (glass > 0.01) diffuseColor.rgb = mix(pigment, paintedGlass(pigment, normal), glass);
`;

/** Finish existing material in place, keeping generated textures and lights. */
export function finishBuildingMaterial(material, surface = "wall") {
  if (
    !material.isMeshStandardMaterial ||
    material.transparent ||
    treated.has(material)
  )
    return material;
  treated.add(material);
  if (surface !== "glass") pigment ??= pigmentTexture();
  const paintedSurface =
    surface === "glass"
      ? "diffuseColor.rgb = paintedGlass(diffuseColor.rgb, normal);"
      : surfaceFinish + (surface === "mixed" ? bakedGlassFinish : "");
  material.onBeforeCompile = (shader) => {
    if (surface !== "glass")
      shader.uniforms.buildingPigment = { value: pigment };
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec3 vBuildingPosition;",
      )
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
         vBuildingPosition = cameraPosition + (vec4(mvPosition.xyz, 0.0) * viewMatrix).xyz;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
         varying vec3 vBuildingPosition;
         ${surface === "glass" ? "" : "uniform sampler2D buildingPigment;"}
         ${surface === "wall" ? "" : glassPaint}`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>\n${paintedSurface}`,
      );
  };
  material.customProgramCacheKey = () => `painted-campus-${surface}`;
  return material;
}

export function finishBuilding(root) {
  const bakedWindows = bakedWindowModels.has(root.name);
  root.traverse((mesh) => {
    if (!mesh.isMesh || /paving|walk_surface/i.test(mesh.name)) return;
    const materials = Array.isArray(mesh.material)
      ? mesh.material
      : [mesh.material];
    for (const material of materials) {
      const glass =
        /glass(light)?$/i.test(mesh.name) || material.name === "Material_25";
      finishBuildingMaterial(
        material,
        glass
          ? "glass"
          : bakedWindows && material.vertexColors
            ? "mixed"
            : "wall",
      );
    }
  });
}
