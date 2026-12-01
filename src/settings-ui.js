import * as THREE from "three";
import { createCampusAvatar, setCharacterAppearance } from "./characters.js";
import {
  campusAppearancePalettes,
  campusAvatarOptions,
  readCampusAppearance,
} from "./character-appearance.js";
import {
  gameAbilities,
  gameKeys,
  keyLabel,
  normalizeName,
  rebind,
} from "./game-settings.js";

const $ = (id) => document.getElementById(id);
const viewOptions = [
  ["follow", "Follow"],
  ["close", "Close"],
  ["wide", "Wide"],
  ["overhead", "Overhead"],
  ["firstPerson", "First person"],
];
const paletteNames = {
  shirt: ["Violet", "Cream", "Terracotta", "Green", "Charcoal"],
  skin: ["Warm tan", "Light", "Amber", "Brown", "Deep brown"],
  hair: ["Soft black", "Cool black", "Chestnut", "Auburn", "Blond"],
  pants: ["Indigo", "Blue gray", "Slate", "Brown", "Olive"],
};

function createPreview(canvas, appearance) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.setSize(230, 250, false);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 230 / 250, 0.1, 20);
  camera.position.set(2.2, 1.45, 3.3);
  camera.lookAt(0, 0.95, 0);
  scene.add(new THREE.HemisphereLight(0xfff6ed, 0xb7a7c8, 2));
  const light = new THREE.DirectionalLight(0xfffaf3, 2);
  light.position.set(3, 5, 2);
  scene.add(light);
  const model = createCampusAvatar(appearance);
  scene.add(model);
  let angle = 0;
  return {
    draw(next) {
      setCharacterAppearance(model, next);
      model.rotation.y = angle;
      renderer.render(scene, camera);
    },
    turn() {
      angle += Math.PI / 2;
    },
  };
}

function row(label, control, detail) {
  const group = document.createElement("label");
  group.className = "settings-row";
  const copy = document.createElement("span");
  copy.textContent = label;
  if (detail) {
    const help = document.createElement("small");
    help.textContent = detail;
    copy.append(help);
  }
  group.append(copy, control);
  return group;
}

export function createSettingsUI(settings, { onChange, onClose, onMenu }) {
  const dialog = $("settings-dialog");
  const contents = $("settings-content");
  const tabs = $("settings-tabs");
  const feedback = $("settings-feedback");
  let current = "controls";
  let capturing;
  let captureButton;
  let previewCanvas;
  let preview;

  function set(key, value) {
    settings[key] = value;
    onChange();
  }

  function toggle(label, initial, change, hint) {
    const input = document.createElement("input");
    input.type = "checkbox";
    input.checked = initial;
    input.addEventListener("change", () => change(input.checked));
    contents.append(row(label, input, hint));
  }

  function select(label, options, selected, change, parent = contents) {
    const control = document.createElement("select");
    for (const [value, name] of options) {
      control.add(new Option(name, value, false, selected === value));
    }
    control.addEventListener("change", () => change(control.value));
    parent.append(row(label, control));
  }

  function showControls() {
    const grouped = document.createElement("div");
    grouped.className = "key-grid";
    for (const [code, label] of gameKeys) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "key-button";
      button.textContent = keyLabel(settings.bindings[code]);
      button.setAttribute("aria-label", `Rebind ${label}`);
      button.addEventListener("click", () => {
        if (captureButton && capturing)
          captureButton.textContent = keyLabel(settings.bindings[capturing]);
        captureButton = button;
        capturing = code;
        button.textContent = "Press a key";
      });
      const item = row(label, button);
      grouped.append(item);
    }
    contents.append(grouped);
  }

  function showDisplay() {
    select("Camera", viewOptions, settings.view, (value) => set("view", value));
    select(
      "Graphics",
      [
        ["low", "Low"],
        ["standard", "Standard"],
        ["high", "High"],
      ],
      settings.quality,
      (value) => set("quality", value),
    );
    select(
      "Frame limit",
      [
        [0, "Unlimited"],
        [30, "30 fps"],
        [60, "60 fps"],
        [120, "120 fps"],
      ],
      settings.frameRate,
      (value) => set("frameRate", Number(value)),
    );
    const sensitivity = document.createElement("input");
    sensitivity.type = "range";
    sensitivity.min = 0.35;
    sensitivity.max = 2.5;
    sensitivity.step = 0.05;
    sensitivity.value = settings.sensitivity;
    sensitivity.addEventListener("input", () =>
      set("sensitivity", Number(sensitivity.value)),
    );
    contents.append(row("Look sensitivity", sensitivity));
    toggle("North-up minimap", settings.northUp, (value) =>
      set("northUp", value),
    );
    toggle("Show frame rate", settings.showFps, (value) =>
      set("showFps", value),
    );
    toggle("Show online players", settings.showPlayers, (value) =>
      set("showPlayers", value),
    );
  }

  function showAbilities() {
    for (const [id, label, hint] of gameAbilities) {
      toggle(
        label,
        settings.abilities[id],
        (value) => {
          settings.abilities[id] = value;
          onChange();
        },
        hint,
      );
    }
  }

  function showWardrobe() {
    settings.appearance = readCampusAppearance(settings.appearance);
    const layout = document.createElement("div");
    layout.className = "wardrobe-layout";
    const portrait = document.createElement("div");
    portrait.className = "wardrobe-portrait";
    if (!previewCanvas) {
      previewCanvas = document.createElement("canvas");
      previewCanvas.setAttribute("aria-label", "Character preview");
      try {
        preview = createPreview(previewCanvas, settings.appearance);
      } catch {
        previewCanvas.hidden = true;
      }
    }
    portrait.append(previewCanvas);
    const rotate = document.createElement("button");
    rotate.type = "button";
    rotate.textContent = "Rotate";
    rotate.hidden = !preview;
    rotate.addEventListener("click", () => {
      preview?.turn();
      preview?.draw(settings.appearance);
    });
    portrait.append(rotate);
    const options = document.createElement("div");
    function changeAppearance(part, value) {
      set("appearance", { ...settings.appearance, [part]: value });
      preview?.draw(settings.appearance);
    }
    select(
      "Avatar",
      campusAvatarOptions,
      settings.appearance.avatar,
      (value) => changeAppearance("avatar", value),
      options,
    );
    const name = document.createElement("input");
    name.type = "text";
    name.maxLength = 24;
    name.placeholder = "Guest";
    name.value = settings.name;
    name.addEventListener("input", () =>
      set("name", normalizeName(name.value)),
    );
    options.append(row("Display name", name));

    for (const [part, colors] of Object.entries(campusAppearancePalettes)) {
      const group = document.createElement("fieldset");
      group.className = "wardrobe-swatches";
      const legend = document.createElement("legend");
      legend.textContent = part[0].toUpperCase() + part.slice(1);
      group.append(legend);
      for (const [i, value] of colors.entries()) {
        const label = document.createElement("label");
        label.style.setProperty("--swatch", value);
        label.title = paletteNames[part][i] ?? value;
        const input = document.createElement("input");
        input.type = "radio";
        input.name = `wardrobe-${part}`;
        input.value = value;
        input.checked = settings.appearance[part] === value;
        input.setAttribute(
          "aria-label",
          `${legend.textContent} ${label.title}`,
        );
        input.addEventListener("change", () => changeAppearance(part, value));
        label.append(input);
        group.append(label);
      }
      options.append(group);
    }
    layout.append(portrait, options);
    contents.append(layout);
    preview?.draw(settings.appearance);
  }

  function render() {
    contents.replaceChildren();
    $("settings-heading").textContent =
      current === "appearance" ? "Your character" : "Game settings";
    feedback.textContent = "";
    capturing = undefined;
    $("reset-keys").hidden = current !== "controls";
    for (const button of tabs.querySelectorAll("button"))
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.panel === current),
      );
    if (current === "controls") showControls();
    else if (current === "abilities") showAbilities();
    else if (current === "display") showDisplay();
    else showWardrobe();
  }

  dialog.addEventListener("keydown", (event) => {
    if (!capturing) return;
    const action = capturing;
    if (event.code === "Escape" || rebind(settings, action, event.code)) {
      onChange();
      render();
      contents
        .querySelector(
          `[aria-label="Rebind ${gameKeys.find(([id]) => id === action)[1]}"]`,
        )
        ?.focus();
    } else
      feedback.textContent =
        "Choose a letter, number, or supported control key.";
    event.stopPropagation();
    event.preventDefault();
  });
  tabs.addEventListener("click", (event) => {
    const panel = event.target.closest("button")?.dataset.panel;
    if (!panel) return;
    current = panel;
    render();
  });
  $("reset-keys").addEventListener("click", () => {
    for (const [code] of gameKeys) settings.bindings[code] = code;
    onChange();
    render();
  });
  $("settings-close").addEventListener("click", onClose);
  $("return-to-title").addEventListener("click", onMenu);
  return {
    open(panel, playing) {
      current = panel;
      $("return-to-title").hidden = !playing;
      render();
    },
  };
}
