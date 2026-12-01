import * as THREE from "three";
import { keyLabel } from "./game-settings.js";

const $ = (id) => document.getElementById(id);

export function createEncounterHUD({
  player,
  scenes,
  camera,
  settings,
  chess,
  bikeStations,
}) {
  const hud = $("hud");
  const encounterText = $("encounter-text");
  const encounterCopy = $("encounter-copy");
  const encounterRemaining = $("encounter-remaining");
  const touchControls = matchMedia("(pointer: coarse)");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const encounterAnchor = new THREE.Vector3();
  const encounterRight = new THREE.Vector3();
  const characterInterval = 28;
  let speech;

  function nearbyBikeStation() {
    return player.mode === "walk" && bikeStations.nearby(player.position);
  }

  function interact() {
    if (hud.hidden || chess.active || document.querySelector("dialog[open]"))
      return;
    if (player.mode === "bike") {
      player.action("ride");
      return;
    }
    if (nearbyBikeStation() && player.action("rentBike")) return;
    const nearby = scenes.nearby(player.position);
    if (!nearby || speech?.id === nearby.id) return;
    if (nearby.id === "chess") {
      speech = undefined;
      encounterText.hidden = true;
      $("toast").hidden = true;
      chess.start();
      return;
    }
    const result = scenes.interact(player.position);
    if (!result) return;
    const startedAt = performance.now();
    const typingInterval = reduceMotion.matches ? 0 : characterInterval;
    speech = {
      id: nearby.id,
      text: result.text,
      startedAt,
      typingInterval,
      endsAt: startedAt + result.text.length * typingInterval + 5000,
    };
  }
  function updateEncounterText(now) {
    if (hud.hidden || chess.active) return;
    if (player.mode === "bike" || nearbyBikeStation()) {
      speech = undefined;
      encounterText.hidden = true;
      return;
    }
    const nearby = scenes.nearby(player.position);
    if (speech && (speech.id !== nearby?.id || now >= speech.endsAt))
      speech = undefined;
    if (!nearby || document.querySelector("dialog[open]")) {
      encounterText.hidden = true;
      return;
    }

    camera.updateMatrixWorld();
    encounterRight.setFromMatrixColumn(camera.matrixWorld, 0);
    nearby.speaker.getWorldPosition(encounterAnchor);
    encounterAnchor.addScaledVector(encounterRight, 0.31).project(camera);
    const left = (encounterAnchor.x + 1) * innerWidth * 0.5 + 16;
    const top = (1 - encounterAnchor.y) * innerHeight * 0.5;
    if (
      encounterAnchor.z < -1 ||
      encounterAnchor.z > 1 ||
      left < 0 ||
      left > innerWidth - 75 ||
      top < 0 ||
      top > innerHeight
    ) {
      encounterText.hidden = true;
      return;
    }

    const instruction = touchControls.matches
      ? "Tap Talk to"
      : `Press ${keyLabel(settings.bindings.KeyE)} to`;
    const action =
      {
        chess: "play chess",
        pigeons: "call the pigeons",
      }[nearby.id] ?? "say hello";
    const text = speech?.text ?? `${instruction} ${action}`;
    const length = speech?.typingInterval
      ? 1 +
        Math.floor(Math.max(0, now - speech.startedAt) / speech.typingInterval)
      : text.length;
    const visible = text.slice(0, length);
    const remaining = text.slice(length);
    if (encounterCopy.textContent !== visible)
      encounterCopy.textContent = visible;
    if (encounterRemaining.textContent !== remaining)
      encounterRemaining.textContent = remaining;
    encounterText.style.left = `${left}px`;
    encounterText.style.top = `${top}px`;
    encounterText.hidden = false;
  }
  return { interact, nearbyBikeStation, update: updateEncounterText };
}
