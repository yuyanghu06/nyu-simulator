import * as THREE from "three";
import { CAMPUS_BOUNDS, loadCampus } from "./world.js";
import { createStreetScenes } from "./street-scenes.js";
import { createParkCrowd } from "./park-crowd.js";
import { createPlayer, PLAYER_HEIGHT, PLAYER_RADIUS } from "./player.js";
import { joinCampus } from "./multiplayer.js";
import { createRemotePlayers } from "./remote-players.js";
import { createAtmosphere } from "./atmosphere.js";
import { createCampusNightLighting } from "./night-lighting.js";
import { createMapUI } from "./map-ui.js";
import { createStreetDressing } from "./street-dressing.js";
import { createParkFences } from "./park-fences.js";
import { createParkGrass } from "./park-grass.js";
import { addBarkDetail, addSurfaceDetail } from "./surface-detail.js";
import { createStreetMarkings } from "./street-markings.js";
import { createFountainDetail } from "./fountain-detail.js";
import { createPlayerShadow } from "./player-shadow.js";
import "./style.css";
import "./hud.css";
import "./responsive.css";
import "./dialogs.css";

const $ = (id) => document.getElementById(id);
const canvas = $("world");
const titleScreen = $("title-screen");
const hud = $("hud");
const multiplayerStatus = $("multiplayer-status");
let game = false,
  player,
  scenes,
  parkCrowd,
  mapUI,
  world,
  fountain,
  playerShadow,
  campusNight,
  multiplayer,
  remotePlayers;
let frameMs = 16.7;
let elapsed = 0,
  lastTime = performance.now(),
  hudTimer = 0,
  nextLightingUpdate = 0;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(
  58,
  innerWidth / innerHeight,
  0.1,
  3000,
);
let renderer;
try {
  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.setSize(innerWidth, innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.type = THREE.PCFShadowMap;
} catch (error) {
  $("loading-copy").textContent =
    "This browser could not start 3D graphics. Enable WebGL and reload.";
  throw error;
}
const atmosphere = createAtmosphere(scene, renderer);
function updateLighting() {
  const { lightsOn, phase } = atmosphere.update();
  canvas.dataset.lighting = phase;
  canvas.dataset.nightLights = String(lightsOn);
  campusNight?.setNight(lightsOn);
}
function syncActivity() {
  player?.setActive(!hud.hidden && !document.querySelector("dialog[open]"));
}
function openDialog(id) {
  if ($(id).open) return;
  $(id).showModal();
  syncActivity();
}
function resumeFromDialog(dialog) {
  dialog.close();
  syncActivity();
  if (game) player?.captureMouse();
}
function toast(text) {
  $("toast").textContent = text;
  $("toast").hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => {
    $("toast").hidden = true;
  }, 3500);
}
function interact() {
  if (!game || document.querySelector("dialog[open]")) return;
  const nearby = scenes.nearby(player.position);
  const result = scenes.interact(player.position);
  if (!result) return;
  if (nearby?.id === "pigeons") {
    toast("Pigeon Man called the flock.");
    return;
  }
  $("conversation-title").textContent = result.title;
  $("conversation-text").textContent = result.text;
  openDialog("conversation-dialog");
}
for (const dialog of document.querySelectorAll("dialog")) {
  dialog
    .querySelector(".close")
    .addEventListener("click", () => resumeFromDialog(dialog));
  dialog.addEventListener("close", () => {
    syncActivity();
    if (!hud.hidden) canvas.focus({ preventScroll: true });
  });
  dialog.addEventListener("click", (e) => {
    if (
      e.target === dialog &&
      (e.clientX < dialog.getBoundingClientRect().left ||
        e.clientX > dialog.getBoundingClientRect().right ||
        e.clientY < dialog.getBoundingClientRect().top ||
        e.clientY > dialog.getBoundingClientRect().bottom)
    )
      resumeFromDialog(dialog);
  });
}
$("conversation-done").addEventListener("click", () =>
  resumeFromDialog($("conversation-dialog")),
);
$("play").addEventListener("click", async () => {
  if (game) return;
  game = true;
  player.setActive(true);
  player.captureMouse();
  let fade;
  if (matchMedia("(prefers-reduced-motion: no-preference)").matches) {
    fade = titleScreen.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 500,
      easing: "ease-out",
      fill: "forwards",
    });
    await fade.finished;
  }
  titleScreen.hidden = true;
  fade?.cancel();
  hud.hidden = false;
  syncActivity();
  canvas.focus({ preventScroll: true });
  startMultiplayer();
});
function startMultiplayer() {
  remotePlayers = createRemotePlayers(scene);
  multiplayer = joinCampus({
    bounds: CAMPUS_BOUNDS,
    getPose: player.getPose,
    onPose: remotePlayers.receivePose,
    onLeave: remotePlayers.remove,
    onStatus({ state, peers }) {
      multiplayerStatus.hidden = state === "disabled";
      multiplayerStatus.dataset.state = state;
      multiplayerStatus.dataset.peers = String(peers);
      const label =
        state === "online"
          ? `${peers + 1} online`
          : state === "connecting"
            ? "Connecting…"
            : "Playing solo";
      if (multiplayerStatus.textContent !== label)
        multiplayerStatus.textContent = label;
    },
  });
}
window.addEventListener("pagehide", () => {
  multiplayer?.close();
  remotePlayers?.dispose();
  multiplayer = remotePlayers = undefined;
});
window.addEventListener("pageshow", (event) => {
  if (event.persisted && !hud.hidden) startMultiplayer();
});
$("minimap-button").addEventListener("click", () => openDialog("map-dialog"));
$("return-title").addEventListener("click", () => {
  game = false;
  $("settings-dialog").close();
  titleScreen.hidden = false;
  hud.hidden = true;
  syncActivity();
});
for (const button of document.querySelectorAll("[data-color]"))
  button.addEventListener("click", () => {
    player?.setShirt(button.dataset.color);
    for (const swatch of document.querySelectorAll("[data-color]"))
      swatch.classList.toggle("selected", swatch === button);
    try {
      localStorage.setItem("nyu-shirt", button.dataset.color);
    } catch {
      /* Browser storage is optional. */
    }
  });
for (const button of document.querySelectorAll("[data-key]")) {
  button.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    button.setPointerCapture(e.pointerId);
    player?.input(button.dataset.key, true);
  });
  for (const event of ["pointerup", "pointercancel", "lostpointercapture"])
    button.addEventListener(event, () =>
      player?.input(button.dataset.key, false),
    );
}
$("touch-interact").addEventListener("click", interact);
window.addEventListener("keydown", (e) => {
  if (hud.hidden || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.repeat)
    return;
  const dialog = document.querySelector("dialog[open]");
  if (dialog) return;
  if (e.code === "KeyM") openDialog("map-dialog");
  if (e.code === "KeyH" || e.code === "Escape") {
    if (e.code === "Escape") e.preventDefault();
    openDialog("settings-dialog");
  }
  if (e.code === "KeyE") interact();
});
window.addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
function updateHUD() {
  const nearest = scenes.nearby(player.position);
  $("interaction").hidden = !nearest;
  if (nearest)
    $("interaction-copy").textContent =
      nearest.prompt || `Talk to ${nearest.name}`;
  const p = player.position;
  const degrees = ((((-player.yaw * 180) / Math.PI) % 360) + 360) % 360;
  $("compass").textContent = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][
    Math.round(degrees / 45) % 8
  ];
  canvas.dataset.playerX = p.x.toFixed(2);
  canvas.dataset.playerY = p.y.toFixed(2);
  canvas.dataset.playerZ = p.z.toFixed(2);
  canvas.dataset.drawCalls = renderer.info.render.calls;
  canvas.dataset.fps = Math.round(1000 / frameMs);
  mapUI.draw();
}
function frame(now) {
  frameMs = frameMs * 0.95 + (now - lastTime) * 0.05;
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;
  elapsed += dt;
  if (now >= nextLightingUpdate) {
    updateLighting();
    nextLightingUpdate = now + 1000;
  }
  if (game && player) player.update(dt, elapsed);
  else {
    const angle = elapsed * 0.022;
    camera.position.set(
      30 + Math.sin(angle - 0.65) * 155,
      62,
      25 - Math.cos(angle - 0.65) * 155,
    );
    camera.lookAt(10, 9, 38);
  }
  if (scenes) scenes.update(dt, elapsed, player.position);
  multiplayer?.tick(now);
  remotePlayers?.update(dt, elapsed);
  parkCrowd?.update(elapsed);
  fountain?.update(elapsed);
  playerShadow?.update(player, game);
  hudTimer += dt;
  if (mapUI && hudTimer > 0.12) {
    updateHUD();
    hudTimer = 0;
  }
  atmosphere.animate(elapsed);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
try {
  world = await loadCampus(scene, (p) => {
    const fraction = typeof p === "number" ? p : p.loaded / p.total;
    $("loading-bar").style.width = `${Math.round(fraction * 100)}%`;
    $("loading-copy").textContent =
      `Building the neighborhood · ${Math.round(fraction * 100)}%`;
  });
  addSurfaceDetail(world.groundMeshes);
  addBarkDetail(world.root);
  scene.add(createStreetMarkings(world.collision.sampleGround));
  fountain = createFountainDetail(world);
  scene.add(fountain.root);
  scenes = createStreetScenes(scene, world.collision);
  const dressing = createStreetDressing(
    world,
    world.collision.sampleGround,
    scenes.points,
  );
  world.collision.addObstacles(dressing.obstacles);
  scene.add(dressing.root);
  campusNight = createCampusNightLighting(world, dressing);
  scene.add(campusNight.root);
  updateLighting();

  const fences = createParkFences(world);
  world.collision.addObstacles(fences.obstacles, { camera: false });
  scene.add(fences.root);
  scene.add(createParkGrass(world.collision, fences.metadata.segments));
  parkCrowd = createParkCrowd(world.collision);
  scene.add(parkCrowd.root);
  player = createPlayer(scene, camera, canvas, world.collision);
  player.setUnlockHandler(() => {
    if (game && !document.querySelector("dialog[open]"))
      openDialog("settings-dialog");
  });
  player.avatar.traverse((object) => {
    object.castShadow = false;
  });
  playerShadow = createPlayerShadow(world.collision);
  scene.add(playerShadow.root);
  renderer.shadowMap.needsUpdate = true;
  try {
    const color = localStorage.getItem("nyu-shirt");
    if (["#7a43d1", "#f2eee5", "#e67352", "#39765a", "#30303d"].includes(color))
      player.setShirt(color);
  } catch {
    /* Optional local preference. */
  }
  mapUI = createMapUI({
    world,
    scenes,
    player,
    travel(place) {
      const spawn = world.collision.findOpenGround(
        place.spawn,
        PLAYER_RADIUS,
        PLAYER_HEIGHT,
      );
      if (!spawn) return;
      player.teleport(
        spawn,
        Math.atan2(spawn[0] - place.position[0], spawn[2] - place.position[2]),
      );
      resumeFromDialog($("map-dialog"));
      toast(place.name);
    },
  });
  $("loading").hidden = true;
  $("play").hidden = false;
  canvas.dataset.ready = "true";
} catch (error) {
  console.error("Campus startup failed", error);
  $("loading-copy").textContent =
    "The neighborhood could not load. Please reload to try again.";
  $("loading-bar").style.width = "0";
  canvas.dataset.ready = "failed";
}
