import * as THREE from "three";

const stops = ["arch", "fountain", "kimmel", "bobst", "courant"];
const storageKey = "nyu-campus-route-best";

function readBest() {
  try {
    return JSON.parse(localStorage.getItem(storageKey) ?? "{}") ?? {};
  } catch {
    return {};
  }
}

export function formatRunTime(ms) {
  const seconds = Math.round(Math.max(0, ms) / 100) / 10;
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${(seconds % 60).toFixed(1).padStart(4, "0")}`;
}

export function createCampusRun(scene, destinations) {
  const route = stops.map((id) =>
    destinations.find((place) => place.id === id),
  );
  const marker = new THREE.Mesh(
    new THREE.ConeGeometry(0.42, 0.92, 5),
    new THREE.MeshBasicMaterial({ color: "#c39bff" }),
  );
  marker.rotation.z = Math.PI;
  marker.visible = false;
  marker.name = "Next campus route stop";
  scene.add(marker);
  const best = readBest();
  let state = "idle";
  let nextIndex = 0;
  let started = 0;
  let elapsed = 0;
  let category = "regular";

  function setTarget() {
    const stop = route[nextIndex];
    if (!stop) return;
    marker.position.set(stop.spawn[0], stop.spawn[1] + 3, stop.spawn[2]);
  }

  return {
    get state() {
      return state;
    },
    get target() {
      return state === "ready" || state === "running" ? route[nextIndex] : null;
    },
    start(withAbilities) {
      if (route.some((place) => !place)) return;
      category = withAbilities ? "abilities" : "regular";
      elapsed = 0;
      nextIndex = 0;
      state = "ready";
      marker.visible = true;
      setTarget();
    },
    cancel() {
      marker.visible = false;
      state = "idle";
      elapsed = 0;
      nextIndex = 0;
    },
    update(position, now, time) {
      const stop = this.target;
      if (!stop) return;
      const [x, y, z] = stop.spawn;
      marker.position.y = y + 2.7 + Math.sin(time * 2.1) * 0.32;
      marker.rotation.y = time * 0.7;
      if (state === "running") elapsed = now - started;
      if (
        Math.hypot(position.x - x, position.z - z) > 5.5 ||
        Math.abs(position.y - y) > 2.4
      )
        return;
      if (state === "ready") {
        state = "running";
        started = now;
      }
      if (++nextIndex === route.length) {
        state = "finished";
        marker.visible = false;
        const old = best[category];
        if (!old || elapsed < old) {
          best[category] = elapsed;
          try {
            localStorage.setItem(storageKey, JSON.stringify(best));
          } catch {
            // The completed time is still shown for this visit.
          }
        }
      } else setTarget();
    },
    text() {
      if (state === "ready") return "Start at Washington Square Arch";
      if (state === "running")
        return `${formatRunTime(elapsed)} · ${nextIndex + 1}/${route.length} · ${route[nextIndex].name}`;
      if (state === "finished")
        return `Finished in ${formatRunTime(elapsed)} · Best ${formatRunTime(best[category])}`;
      return "";
    },
  };
}
