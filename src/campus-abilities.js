import * as THREE from "three";

const reach = 1.32;

function makeEquipment(scene) {
  const cord = new THREE.Line(
    new THREE.BufferGeometry().setAttribute(
      "position",
      new THREE.BufferAttribute(new Float32Array(6), 3),
    ),
    new THREE.LineBasicMaterial({ color: "#e6d0ff" }),
  );
  cord.name = "Swing line";
  cord.visible = false;
  cord.frustumCulled = false;
  const glider = new THREE.Group();
  glider.name = "Violet glider";
  glider.visible = false;
  const fabric = new THREE.BufferGeometry();
  fabric.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(
      [
        0, 0.12, 0.4, -1.28, -0.06, -0.34, -0.48, 0.04, -0.56, 0, -0.06, -0.67,
        0.48, 0.04, -0.56, 1.28, -0.06, -0.34,
      ],
      3,
    ),
  );
  fabric.addGroup(0, 3, 0);
  fabric.addGroup(3, 6, 1);
  fabric.addGroup(9, 3, 0);
  fabric.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5]);
  fabric.computeVertexNormals();
  glider.add(
    new THREE.Mesh(
      fabric,
      ["#7852af", "#ac85d0"].map(
        (color) =>
          new THREE.MeshStandardMaterial({
            color,
            side: THREE.DoubleSide,
            roughness: 0.87,
          }),
      ),
    ),
  );
  const frame = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-1.28, -0.06, -0.34),
    new THREE.Vector3(0, 0.12, 0.4),
    new THREE.Vector3(1.28, -0.06, -0.34),
    new THREE.Vector3(0.36, -0.4, 0),
    new THREE.Vector3(-0.36, -0.4, 0),
    new THREE.Vector3(-1.28, -0.06, -0.34),
  ]);
  glider.add(
    new THREE.Line(frame, new THREE.LineBasicMaterial({ color: "#3c2943" })),
  );
  scene.add(cord, glider);
  return { cord, glider };
}

function nearWallEdge(polygon, x, z) {
  for (let i = 0; i < polygon.length; i++) {
    const [ax, az] = polygon[i];
    const [bx, bz] = polygon[(i + 1) % polygon.length];
    const dx = bx - ax;
    const dz = bz - az;
    const fit = THREE.MathUtils.clamp(
      ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1),
      0,
      1,
    );
    if (Math.hypot(x - ax - fit * dx, z - az - fit * dz) < 1.2) return true;
  }
  return false;
}

/** Find an elevated spot at the near face of an existing mapped wall. */
function findAnchor(position, yaw, collision) {
  const height = Math.min(23, position.y + 9.4);
  for (const offset of [0.65, -0.65, 0.31, -0.31, 0, 1.08, -1.08]) {
    const dx = -Math.sin(yaw + offset);
    const dz = -Math.cos(yaw + offset);
    for (let distance = 3; distance <= 24; distance += 1) {
      const x = position.x + dx * distance;
      const z = position.z + dz * distance;
      if (
        !collision.isBlocked(x, z, 0.1, {
          camera: true,
          bottom: height - 0.3,
          top: height + 0.3,
        })
      )
        continue;
      // Bounds and foliage also block the camera. Require an actual tall wall
      // footprint at this point and keep the line end just out from the face.
      const wall = collision.obstacles?.some(
        (item) => item.top === Infinity && nearWallEdge(item.polygon, x, z),
      );
      if (wall) return new THREE.Vector3(x - dx * 0.9, height, z - dz * 0.9);
      break;
    }
  }
  return null;
}

function sideWall(position, direction, collision) {
  for (const side of [-1, 1]) {
    const x = position.x + direction.z * side * 0.93;
    const z = position.z - direction.x * side * 0.93;
    if (
      collision.isBlocked(x, z, 0.16, {
        camera: true,
        bottom: position.y + 0.24,
        top: position.y + 1.8,
      })
    )
      return side;
  }
  return 0;
}

function reachableLedge(position, direction, floorAt, clearsBody) {
  for (let distance = 0.8; distance <= 1.8; distance += 0.2) {
    const x = position.x + direction.x * distance;
    const z = position.z + direction.z * distance;
    const y = floorAt(x, z);
    const above = y - position.y;
    if (above > 0.26 && above <= reach && clearsBody(x, z, y + 0.025))
      return new THREE.Vector3(x, y + 0.025, z);
  }
  return null;
}

export function createCampusAbilities(scene, collision, preferences) {
  const { cord, glider } = makeEquipment(scene);
  const radial = new THREE.Vector3();
  let anchor = null;
  let rope = 0;
  let anchorRetry = 0;
  let coast = 0;
  let wantsSwing = false;
  let wantsGlide = false;
  let wantsCharge = false;
  let charge = 0;
  let chargedJump = 0;
  let doubleUsed = false;
  let wallTimer = 0;
  let ledge = null;
  let ledgeLockout = 0;
  let climbing = false;
  let mode = "walk";
  let wallSide = 0;
  const enabled = (name) => Boolean(preferences()?.[name]);
  function reset() {
    anchor = ledge = null;
    charge = chargedJump = 0;
    wallTimer = wallSide = ledgeLockout = 0;
    anchorRetry = coast = 0;
    wantsSwing = wantsGlide = wantsCharge = doubleUsed = climbing = false;
    mode = "walk";
    cord.visible = glider.visible = false;
  }
  return {
    reset,
    get mode() {
      return mode;
    },
    get charge() {
      return charge;
    },
    get wallSide() {
      return wallSide;
    },
    action(name, down, grounded, airHeight = 0) {
      switch (name) {
        case "swing":
          wantsSwing = down && enabled("swing");
          if (!wantsSwing) {
            if (anchor) coast = 0.43;
            anchor = null;
            anchorRetry = 0;
          }
          return enabled("swing");
        case "glide":
          if (down && enabled("glide") && !grounded && airHeight >= 0.12) {
            wantsGlide = !wantsGlide;
            return true;
          }
          return false;
        case "charge":
          if (down && enabled("charge") && grounded) {
            wantsCharge = true;
            return true;
          }
          if (!down && wantsCharge) {
            chargedJump = grounded ? 5.7 + charge * 6.8 : 0;
            wantsCharge = false;
            charge = 0;
            return true;
          }
          return false;
        case "drop":
          if (down && ledge) {
            ledge = null;
            climbing = false;
            ledgeLockout = 0.6;
            return true;
          }
          return false;
        default:
          return false;
      }
    },
    advance({
      dt,
      position,
      velocity,
      velocityY,
      grounded,
      jump,
      sprint,
      desired,
      yaw,
      floorAt,
      clearsBody,
    }) {
      const result = { gravity: 17, lift: 0, dynamic: false, held: false };
      mode = "walk";
      wallSide = 0;
      ledgeLockout = Math.max(0, ledgeLockout - dt);
      coast = Math.max(0, coast - dt);
      if (grounded) {
        coast = 0;
        if (!anchor) wantsGlide = false;
        doubleUsed = false;
        wallTimer = 0;
        if (wantsCharge && enabled("charge"))
          charge = Math.min(1, charge + dt * 1.25);
      } else {
        wantsCharge = false;
        charge = 0;
      }
      if (chargedJump && grounded && enabled("charge"))
        result.lift = chargedJump;
      chargedJump = 0;

      if (!enabled("ledge")) ledge = null;
      if (ledge) {
        mode = "ledge";
        result.held = true;
        velocity.set(0, 0, 0);
        if (jump) climbing = true;
        if (climbing) {
          if (position.y < ledge.y) {
            const up = Math.min(ledge.y, position.y + dt * 3.7);
            if (clearsBody(position.x, position.z, up)) position.y = up;
            else {
              ledge = null;
              climbing = false;
            }
          } else {
            const distance = Math.hypot(
              ledge.x - position.x,
              ledge.z - position.z,
            );
            const t = Math.min(1, (dt * 2.6) / Math.max(0.001, distance));
            const x = THREE.MathUtils.lerp(position.x, ledge.x, t);
            const z = THREE.MathUtils.lerp(position.z, ledge.z, t);
            if (clearsBody(x, z, position.y)) position.set(x, position.y, z);
            if (t === 1 || !clearsBody(x, z, position.y)) {
              ledge = null;
              climbing = false;
              ledgeLockout = 0.46;
            }
          }
        }
        return result;
      }

      if (wantsSwing && enabled("swing")) {
        anchorRetry = Math.max(0, anchorRetry - dt);
        if (!anchor && anchorRetry === 0) {
          anchor = findAnchor(position, yaw, collision);
          anchorRetry = 0.18;
          if (anchor) {
            radial.copy(position).y += 1.4;
            rope = Math.max(4, radial.distanceTo(anchor) - 0.65);
            velocity.x -= Math.sin(yaw) * 4.8;
            velocity.z -= Math.cos(yaw) * 4.8;
            result.lift = grounded ? 4.8 : Math.max(2.3, velocityY);
          }
        }
        if (anchor) {
          mode = "swing";
          result.dynamic = true;
          radial.copy(position).y += 1.4;
          radial.sub(anchor);
          const length = radial.length();
          radial.divideScalar(Math.max(length, 0.01));
          const strain = length - rope;
          const away =
            radial.x * velocity.x +
            radial.y * velocityY +
            radial.z * velocity.z;
          const pull = THREE.MathUtils.clamp(strain * 18 + away * 2, 0, 30);
          velocity.x -= (radial.x * pull + Math.sin(yaw) * 5) * dt;
          velocity.z -= (radial.z * pull + Math.cos(yaw) * 5) * dt;
          velocity.clampLength(0, 13.5);
          result.verticalDelta = -radial.y * pull * dt;
          result.gravity = 10;
          return result;
        }
      } else anchor = null;

      if (!grounded && desired.lengthSq() > 0.02) {
        if (
          enabled("ledge") &&
          ledgeLockout === 0 &&
          velocityY <= 1.8 &&
          position.y >= floorAt(position.x, position.z) + 0.32
        ) {
          const next = reachableLedge(position, desired, floorAt, clearsBody);
          if (next && clearsBody(position.x, position.z, next.y - 1.08)) {
            ledge = next;
            mode = "ledge";
            position.y = Math.max(
              floorAt(position.x, position.z),
              next.y - 1.08,
            );
            result.held = true;
            velocity.set(0, 0, 0);
            return result;
          }
        }
        if (sprint && enabled("wallRun") && wallTimer < 1.28) {
          wallSide = sideWall(position, desired, collision);
          if (wallSide) {
            wallTimer += dt;
            mode = "wallRun";
            result.gravity = 1.4;
            if (jump) {
              velocity.x -= desired.z * wallSide * 5.2;
              velocity.z += desired.x * wallSide * 5.2;
              result.dynamic = true;
              result.lift = 5.15;
              wallTimer = 1.28;
            } else if (velocityY < 0.7)
              result.verticalDelta = (0.7 - velocityY) * Math.min(1, dt * 9);
            return result;
          }
        }
      }

      if (!grounded && jump && enabled("doubleJump") && !doubleUsed) {
        result.lift = 5.05;
        doubleUsed = true;
      }
      if (!grounded && wantsGlide && enabled("glide")) {
        mode = "glide";
        result.gravity = 3.3;
        result.maxFall = 2.5;
        if (desired.lengthSq() < 0.001)
          desired.set(-Math.sin(yaw), 0, -Math.cos(yaw));
      }
      if (coast > 0 && mode === "walk") {
        velocity.multiplyScalar(Math.exp(-dt * 1.8));
        result.dynamic = true;
      }
      return result;
    },
    draw(position, facing) {
      cord.visible = mode === "swing" && Boolean(anchor);
      if (cord.visible) {
        const attribute = cord.geometry.attributes.position;
        attribute.setXYZ(0, position.x, position.y + 1.45, position.z);
        attribute.setXYZ(1, anchor.x, anchor.y, anchor.z);
        attribute.needsUpdate = true;
      }
      glider.visible = mode === "glide";
      if (glider.visible) {
        glider.position.copy(position).y += 2.02;
        glider.rotation.y = facing;
      }
    },
  };
}
