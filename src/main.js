import * as THREE from "three";
import { CAMPUS_BOUNDS, loadCampus } from "./world.js";
import { createStreetScenes } from "./street-scenes.js";
import { createParkCrowd } from "./park-crowd.js";
import { createPlayer, PLAYER_HEIGHT, PLAYER_RADIUS } from "./player.js";
import { joinCampus } from "./multiplayer.js";
import { createRemotePlayers } from "./remote-players.js";
import { createAtmosphere } from "./atmosphere.js";
import { createCampusWeather } from "./campus-weather.js";
import { createPrecipitation } from "./weather-effects.js";
import { createCampusNightLighting } from "./night-lighting.js";
import { createMapUI } from "./map-ui.js";
import { createStreetDressing } from "./street-dressing.js";
import { createParkFences } from "./park-fences.js";
import { createParkGrass } from "./park-grass.js";
import { addBarkDetail, addSurfaceDetail } from "./surface-detail.js";
import { createStreetMarkings } from "./street-markings.js";
import { createFountainDetail } from "./fountain-detail.js";
import { createPlayerShadow } from "./player-shadow.js";
import { createEncounterHUD } from "./encounter-hud.js";
import { createCampusRun } from "./campus-run.js";
import {
  loadGameSettings,
  storeGameSettings,
  keyLabel,
} from "./game-settings.js";
import { createSettingsUI } from "./settings-ui.js";
import { setCharacterAppearance } from "./characters.js";
import { bindTouch, createPlayHUD, updateTagHUD } from "./play-hud.js";
import { createChessSession } from "./chess-session.js";
import { createBikeStations } from "./bike-stations.js";
import { createBikePedestrians } from "./bike-pedestrians.js";
import "./style.css";
import "./hud.css";
import "./responsive.css";
import "./dialogs.css";
import "./play-ui.css";
const $ = (id) => document.getElementById(id);
const canvas = $("world");
const titleScreen = $("title-screen");
const hud = $("hud");
const multiplayerStatus = $("multiplayer-status");
const touchControls = matchMedia("(pointer: coarse)");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
const settings = loadGameSettings();
let game = false,
  player,
  chess,
  scenes,
  parkCrowd,
  parkGrass,
  bikePedestrians,
  encounter,
  route,
  mapUI,
  refreshHUD,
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
  nextLightingUpdate = 0,
  frameDue = 0;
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
const precipitation = createPrecipitation(camera);
scene.add(precipitation.root);
canvas.dataset.weather = "clear";
const campusWeather = createCampusWeather((condition) => {
  atmosphere.setWeather(condition);
  precipitation.setCondition(condition);
  canvas.dataset.weather = condition;
  updateLighting();
});
function updateLighting() {
  const { lightsOn, buildingLightsOn, phase } = atmosphere.update();
  canvas.dataset.lighting = phase;
  canvas.dataset.nightLights = String(lightsOn);
  canvas.dataset.buildingLights = String(buildingLightsOn);
  campusNight?.setNight(lightsOn, buildingLightsOn);
}
function syncActivity() {
  player?.setActive(
    !hud.hidden && !chess?.active && !document.querySelector("dialog[open]"),
  );
}
function openDialog(id) {
  if (chess?.active || $(id).open) return;
  $(id).showModal();
  syncActivity();
}
function resumeFromDialog(dialog) {
  dialog.close();
  syncActivity();
  if (game && !touchControls.matches) player?.captureMouse();
}
function toast(text) {
  $("toast").textContent = text;
  $("toast").hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => {
    $("toast").hidden = true;
  }, 3500);
}
for (const dialog of document.querySelectorAll("dialog")) {
  dialog
    .querySelector(".close:not(#settings-close)")
    ?.addEventListener("click", () => resumeFromDialog(dialog));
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
$("play").addEventListener("click", async () => {
  if (game) return;
  game = true;
  player.setActive(true);
  if (!touchControls.matches) player.captureMouse();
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
  remotePlayers.setVisible?.(settings.showPlayers);
  multiplayer = joinCampus({
    bounds: CAMPUS_BOUNDS,
    getPose: () => ({
      ...player.getPose(),
      name: settings.name,
      appearance: player.avatar.userData.appearance,
    }),
    onTag: updateTagHUD,
    onPose: remotePlayers.receivePose,
    onLeave: remotePlayers.remove,
    onStatus({ state, peers }) {
      $("tag-tool").hidden = state !== "online" || !peers;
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
function stopMultiplayer() {
  multiplayer?.close();
  remotePlayers?.dispose();
  multiplayer = remotePlayers = undefined;
  $("tag-tool").hidden = true;
  updateTagHUD({ phase: "idle" });
}
window.addEventListener("pagehide", stopMultiplayer);
window.addEventListener("pageshow", (event) => {
  if (event.persisted && !hud.hidden) startMultiplayer();
});
$("minimap-button").addEventListener("click", () => openDialog("map-dialog"));
const settingsDialog = $("settings-dialog");
function applySettings() {
  storeGameSettings(settings);
  const scale =
    settings.quality === "high" ? 2 : settings.quality === "low" ? 1 : 1.5;
  const ratio = Math.min(devicePixelRatio, scale);
  if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
  const shadows = settings.quality !== "low";
  if (renderer.shadowMap.enabled !== shadows) {
    renderer.shadowMap.enabled = shadows;
    renderer.shadowMap.needsUpdate = true;
  }
  if (player) {
    setCharacterAppearance(player.avatar, settings.appearance);
    if (player.view !== settings.view) player.setView(settings.view);
  }
  remotePlayers?.setVisible?.(settings.showPlayers);
  $("minimap-button").title =
    `Campus map (${keyLabel(settings.bindings.KeyM)})`;
}
const settingsUI = createSettingsUI(settings, {
  onChange: applySettings,
  onClose: () => resumeFromDialog(settingsDialog),
  onMenu() {
    game = false;
    hud.hidden = true;
    titleScreen.hidden = false;
    route.cancel();
    stopMultiplayer();
    resumeFromDialog(settingsDialog);
  },
});
function showSettings(panel) {
  settingsUI.open(panel, game);
  openDialog("settings-dialog");
}
$("customize").addEventListener("click", () => showSettings("appearance"));
$("settings-tool").addEventListener("click", () => showSettings("controls"));
function act(name, down) {
  player?.action?.(name, down);
  if (player?.view !== undefined && settings.view !== player.view) {
    settings.view = player.view;
    storeGameSettings(settings);
  }
}
bindTouch({
  input: (key, down) => player?.input(key, down),
  analog: (right, forward) => player?.setAnalog(right, forward),
  action: act,
});
$("touch-interact").addEventListener("click", () => encounter?.interact());
$("bike-tool").addEventListener("click", () => {
  if (player.mode === "bike" || encounter.nearbyBikeStation())
    encounter.interact();
  else act(player.bikeNearby ? "ride" : "bike");
});
$("view-tool").addEventListener("click", () => act("view"));
function startRoute() {
  if (!route || route.target) return;
  route.start(Object.values(settings.abilities).some(Boolean));
}
$("route-tool").addEventListener("click", startRoute);
$("route-cancel").addEventListener("click", () => route.cancel());
function inviteTag() {
  if (!multiplayer?.inviteTag?.())
    toast("Come closer to another player to invite them.");
}
$("tag-tool").addEventListener("click", inviteTag);
$("tag-accept").addEventListener("click", () => multiplayer?.acceptTag?.());
$("tag-dismiss").addEventListener("click", () => {
  if (!multiplayer?.declineTag?.()) multiplayer?.leaveTag?.();
  updateTagHUD({ phase: "idle" });
});
const actions = {
  KeyB: "bike",
  KeyG: "ride",
  KeyF: "view",
  KeyQ: "shoulder",
  KeyV: "firstPerson",
  KeyR: "swing",
  KeyX: "glide",
  KeyC: "charge",
};
function standardKey(code) {
  return Object.keys(settings.bindings).find(
    (key) => settings.bindings[key] === code,
  );
}
window.addEventListener("keydown", (event) => {
  if (
    hud.hidden ||
    /INPUT|TEXTAREA|SELECT/.test(event.target.tagName) ||
    event.repeat ||
    document.querySelector("dialog[open]")
  )
    return;
  if (chess?.active) {
    if (event.code === "Escape") chess.leave();
    return;
  }
  const key = standardKey(event.code);
  if (actions[key]) act(actions[key], true);
  if (key === "KeyM") openDialog("map-dialog");
  if (key === "KeyO") showSettings("controls");
  if (key === "KeyE") encounter?.interact();
  if (key === "KeyH") startRoute();
  if (key === "KeyT") inviteTag();
  if (key === "KeyY") settings.northUp = !settings.northUp;
  if (key === "Backquote") settings.showFps = !settings.showFps;
  if (key === "KeyY" || key === "Backquote") storeGameSettings(settings);
});
window.addEventListener("keyup", (event) => {
  const key = standardKey(event.code);
  if (key === "KeyR" || key === "KeyC") act(actions[key], false);
});
window.addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  chess?.resize();
});
function frame(now) {
  requestAnimationFrame(frame);
  const interval = settings.frameRate ? 1000 / settings.frameRate : 0;
  if (interval && now + 0.25 < frameDue) return;
  frameDue = Math.max(now - interval, frameDue) + interval;
  frameMs = frameMs * 0.95 + (now - lastTime) * 0.05;
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;
  elapsed += dt;
  if (now >= nextLightingUpdate) {
    updateLighting();
    if (!hud.hidden) campusWeather.refresh(now);
    nextLightingUpdate = now + 1000;
  }
  if (game && player) {
    player.update(dt, elapsed);
    bikePedestrians.update(dt, player);
  } else {
    const angle = reduceMotion.matches ? 0 : elapsed * 0.047;
    camera.position.set(
      9 + Math.sin(angle - 0.89) * 116,
      46,
      13 - Math.cos(angle - 0.89) * 116,
    );
    camera.lookAt(-1, 8, 3);
  }
  chess?.update(now);
  if (scenes) scenes.update(dt, elapsed, player.position);
  encounter?.update(now);
  if (game && route) route.update(player.position, now, elapsed);
  multiplayer?.tick(now);
  remotePlayers?.update(dt, elapsed);
  parkCrowd?.update(elapsed);
  const motionAllowed = !reduceMotion.matches;
  parkGrass?.update(elapsed, motionAllowed);
  precipitation.update(elapsed, motionAllowed);
  fountain?.update(elapsed);
  playerShadow?.update(player, game);
  hudTimer += dt;
  if (refreshHUD && hudTimer > 0.12) {
    refreshHUD(frameMs, renderer.info.render.calls);
    hudTimer = 0;
  }
  atmosphere.animate(elapsed);
  renderer.render(scene, chess?.active ? chess.camera : camera);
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
  fountain = createFountainDetail(world, atmosphere.waterLight);
  scene.add(fountain.root);
  scenes = createStreetScenes(scene, world.collision, {
    touchControls: touchControls.matches,
  });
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
  const bikeStations = createBikeStations(world.collision);
  world.collision.addObstacles(bikeStations.obstacles);
  bikePedestrians = createBikePedestrians(world.collision);
  scene.add(bikeStations.root, bikePedestrians.root);
  parkGrass = createParkGrass(world.collision, fences.metadata.segments);
  scene.add(parkGrass.root);
  parkCrowd = createParkCrowd(world.collision);
  scene.add(parkCrowd.root);
  player = createPlayer(scene, camera, canvas, world.collision, {
    settings,
    fountainCenter: world.fountainCenter,
    fountainBasin: world.fountainBasin,
  });
  player.avatar.traverse((object) => {
    object.castShadow = false;
  });
  chess = createChessSession({
    table: scenes.chess,
    player,
    canvas,
    hud,
    onActivity(seated) {
      syncActivity();
      canvas.focus({ preventScroll: true });
      if (!seated && !touchControls.matches) player.captureMouse();
    },
  });
  encounter = createEncounterHUD({
    player,
    scenes,
    camera,
    settings,
    chess,
    bikeStations,
  });
  playerShadow = createPlayerShadow(world.collision);
  scene.add(playerShadow.root);
  renderer.shadowMap.needsUpdate = true;
  applySettings();
  mapUI = createMapUI({
    world,
    scenes,
    player,
    settings,
    bikeStations: bikeStations.places,
    routeTarget: () => route?.target,
    travel(place) {
      const spawn = world.collision.findOpenGround(
        place.spawn,
        PLAYER_RADIUS,
        PLAYER_HEIGHT,
      );
      if (!spawn) return toast("No walkable ground near that pin.");
      if (route?.target) route.cancel();
      const lookAt = new THREE.Vector3().fromArray(place.position);
      if (place.id === "chess")
        lookAt.lerp(
          scenes.chess.root.getWorldPosition(new THREE.Vector3()),
          0.62,
        );
      player.teleport(
        spawn,
        Math.atan2(spawn[0] - lookAt.x, spawn[2] - lookAt.z),
      );
      resumeFromDialog($("map-dialog"));
      toast(place.name);
    },
  });
  route = createCampusRun(scene, mapUI.destinations);
  refreshHUD = createPlayHUD({
    player,
    settings,
    map: mapUI,
    route,
    encounter,
  });
  $("loading").hidden = true;
  $("customize").hidden = false;
  titleScreen.classList.add("is-ready");
  $("play").hidden = false;
  canvas.dataset.ready = "true";
} catch (error) {
  console.error("Campus startup failed", error);
  $("loading-copy").textContent =
    "The neighborhood could not load. Please reload to try again.";
  $("loading-bar").style.width = "0";
  canvas.dataset.ready = "failed";
}
