import { keyLabel } from "./game-settings.js";

const $ = (id) => document.getElementById(id);
const touchControls = matchMedia("(pointer: coarse)");
const nyuClock = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York",
  hour: "numeric",
  minute: "2-digit",
});
const directions = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
const weatherNames = {
  clear: "Clear",
  cloudy: "Cloudy",
  fog: "Fog",
  rain: "Rain",
  snow: "Snow",
};

function text(id, value) {
  const element = $(id);
  if (element.textContent !== value) element.textContent = value;
}

export function createPlayHUD({ player, settings, map, route, encounter }) {
  const canvas = $("world");
  return (frameMs, drawCalls) => {
    const p = player.position;
    canvas.dataset.playerX = p.x.toFixed(2);
    canvas.dataset.playerY = p.y.toFixed(2);
    canvas.dataset.playerZ = p.z.toFixed(2);
    canvas.dataset.drawCalls = drawCalls;
    canvas.dataset.fps = Math.round(1000 / frameMs);
    canvas.dataset.playerView = player.view ?? "follow";
    canvas.dataset.playerMode = player.mode ?? "walk";
    const frameRate = canvas.dataset.fps;
    const weather = canvas.dataset.weather;
    const bikeStation = Boolean(encounter.nearbyBikeStation());
    const degrees = ((((-player.yaw * 180) / Math.PI) % 360) + 360) % 360;
    text("compass", directions[Math.round(degrees / 45) % 8]);
    text("campus-place", map.area());
    $("campus-place").hidden = !$("toast").hidden;
    text("campus-time", nyuClock.format(new Date()));
    text("campus-weather", weatherNames[weather] ?? "");
    $("fps-readout").hidden = !settings.showFps;
    if (settings.showFps) text("fps-readout", `${frameRate} fps`);
    text("route-status", route.text());
    $("route-hud").hidden = route.state === "idle";
    const ride = player.mode === "bike";
    const bikeParked = player.bikeNearby;
    const interactionKey = touchControls.matches
      ? ""
      : ` (${keyLabel(settings.bindings.KeyE)})`;
    const bikeLabel = ride
      ? `Dismount${interactionKey}`
      : bikeStation
        ? `Borrow bike${interactionKey}`
        : bikeParked
          ? "Ride bike"
          : "Bike";
    text("bike-tool", bikeLabel);
    $("touch-interact").hidden = ride;
    text("touch-interact", bikeStation ? "Borrow bike" : "Talk");
    $("touch-ride").hidden = !ride && (bikeStation || !bikeParked);
    text("touch-ride", ride ? "Dismount" : "Ride");
    for (const id of ["swing", "glide", "charge"])
      $(`touch-${id}`).hidden =
        !settings.abilities[id] &&
        !(id === "charge" && player.mode === "ledge");
    text("touch-charge", player.mode === "ledge" ? "Drop" : "Charge");
    map.draw();
  };
}

export function updateTagHUD({ phase, peerName, isIt, remaining, outgoing }) {
  const messages = {
    unavailable: "No nearby player to invite",
    invited: `${peerName} invited you to play tag`,
    waiting: outgoing ? `Waiting for ${peerName}` : "Ready to start",
    countdown: `Tag starts in ${remaining}`,
    playing: `${isIt ? "You’re it" : "Keep away"} · ${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, "0")}`,
    finished: "Tag ended",
  };
  $("tag-hud").hidden = !messages[phase];
  $("tag-accept").hidden = phase !== "invited";
  text("tag-status", messages[phase] ?? "");
  text(
    "tag-dismiss",
    phase === "invited" ? "Decline" : phase === "playing" ? "Leave" : "Close",
  );
}

export function bindTouch({ input, analog, action }) {
  const pad = $("touch-stick");
  let pointer;
  const move = (event) => {
    if (event.pointerId !== pointer) return;
    const rect = pad.getBoundingClientRect();
    const dx = event.clientX - rect.left - rect.width / 2;
    const dy = event.clientY - rect.top - rect.height / 2;
    const clamp = Math.max(1, Math.hypot(dx, dy) / 29);
    pad.style.setProperty("--stick-x", `${dx / clamp}px`);
    pad.style.setProperty("--stick-y", `${dy / clamp}px`);
    const distance = Math.hypot(dx, dy);
    if (distance < 7) analog(0, 0);
    else {
      const reach = Math.min(1, (distance - 7) / 22);
      analog((dx / distance) * reach, (-dy / distance) * reach);
    }
  };
  pad.addEventListener("pointerdown", (event) => {
    if (pointer !== undefined) return;
    pointer = event.pointerId;
    pad.setPointerCapture(pointer);
    move(event);
  });
  pad.addEventListener("pointermove", move);

  function bindHold(button, change) {
    button.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      change(true);
    });
    for (const event of ["pointerup", "pointercancel", "lostpointercapture"])
      button.addEventListener(event, () => change(false));
  }

  for (const event of ["pointerup", "pointercancel", "lostpointercapture"]) {
    pad.addEventListener(event, (e) => {
      if (e.pointerId !== pointer) return;
      pointer = undefined;
      pad.style.removeProperty("--stick-x");
      pad.style.removeProperty("--stick-y");
      analog(0, 0);
    });
  }
  for (const button of document.querySelectorAll("[data-key]"))
    bindHold(button, (down) => input(button.dataset.key, down));
  for (const button of document.querySelectorAll("[data-hold]"))
    bindHold(button, (down) => action(button.dataset.hold, down));
  for (const button of document.querySelectorAll(
    ".touch-actions [data-action]",
  ))
    button.addEventListener("click", () => action(button.dataset.action));
}
