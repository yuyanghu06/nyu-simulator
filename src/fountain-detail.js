import * as THREE from "three";

export function createFountainDetail(world) {
  const oldSpray = world.root.getObjectByName(
    "Eight_arcing_fountain_sprays_and_central_plume",
  );
  if (oldSpray) oldSpray.visible = false;
  const [x, , z] = world.fountainCenter;
  const root = new THREE.Group();
  root.name = "Fountain ripples and spray";
  root.position.set(x, 1.278, z);

  const time = { value: 0 };
  const pool = new THREE.Mesh(
    new THREE.CircleGeometry(9.09, 80),
    new THREE.ShaderMaterial({
      uniforms: { time },
      vertexShader: `
        varying vec2 poolXZ;
        void main() {
          poolXZ = position.xy;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        uniform float time;
        varying vec2 poolXZ;
        void main() {
          float distanceToCenter = length(poolXZ);
          float ripples = sin(distanceToCenter * 13.0 - time * 4.0);
          float water = sin(poolXZ.x * 9.1 + poolXZ.y * 4.4 + time * 2.2)
            * sin(poolXZ.y * 7.7 - time * 1.3);
          float glint = pow(max(0.0, ripples * 0.42 + water * 0.58), 5.0);
          float rim = smoothstep(8.0, 9.1, distanceToCenter);
          vec3 color = mix(vec3(0.095, 0.23, 0.245), vec3(0.17, 0.30, 0.31), rim);
          gl_FragColor = vec4(color + vec3(0.18, 0.25, 0.24) * glint, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }),
  );
  pool.rotation.x = -Math.PI / 2;
  root.add(pool);

  const streams = 9;
  const droplets = 46;
  const spray = new THREE.InstancedMesh(
    new THREE.SphereGeometry(1, 6, 4),
    new THREE.MeshBasicMaterial({ color: "#bbdfdf" }),
    streams * droplets,
  );
  spray.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  // The fixed bound encloses the highest point of the moving plume.
  spray.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 3, 0), 10);
  root.add(spray);
  const drop = new THREE.Object3D();
  return {
    root,
    update(elapsed) {
      time.value = elapsed;
      for (let stream = 0; stream < streams; stream++) {
        const central = stream === streams - 1;
        const heading = (stream * Math.PI) / 4;
        for (let i = 0; i < droplets; i++) {
          const phase = (i / droplets + elapsed * (central ? 0.52 : 0.64)) % 1;
          const drift = Math.sin(i * 39.12 + stream * 8.1) * 0.17;
          const height = (central ? 5.1 : 2.9) * 4 * phase * (1 - phase);
          const reach = central ? phase * 1.25 : 0.6 + phase * 6.7;
          const direction = central ? i * 2.39996 : heading + drift * 0.13;
          drop.position.set(
            Math.cos(direction) * reach,
            height + (central ? (1 - phase) * 1.47 : 0.04) + drift * phase,
            Math.sin(direction) * reach,
          );
          const width = 0.027 + Math.abs(drift) * 0.17;
          drop.scale.set(width, width * (central ? 2.9 : 1.7), width);
          drop.updateMatrix();
          spray.setMatrixAt(stream * droplets + i, drop.matrix);
        }
      }
      spray.instanceMatrix.needsUpdate = true;
    },
  };
}
