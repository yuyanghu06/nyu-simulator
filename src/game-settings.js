export const gameKeys = [
  ["KeyW", "Forward"],
  ["KeyA", "Left"],
  ["KeyS", "Back"],
  ["KeyD", "Right"],
  ["ShiftLeft", "Sprint or wall run"],
  ["Space", "Jump or climb"],
  ["KeyE", "Talk, borrow a bike, or dismount"],
  ["KeyB", "Call bicycle"],
  ["KeyG", "Mount or dismount"],
  ["KeyF", "Change view"],
  ["KeyQ", "Swap shoulders"],
  ["KeyV", "First person"],
  ["KeyM", "Campus map"],
  ["KeyO", "Game settings"],
  ["KeyY", "Rotate minimap"],
  ["KeyR", "Swing"],
  ["KeyX", "Glide"],
  ["KeyC", "Charge jump or drop"],
  ["KeyH", "Timed campus route"],
  ["KeyT", "Tag"],
  ["Backquote", "Show frame rate"],
];

export const gameAbilities = [
  ["swing", "Swing", "Hold near a building to swing from it."],
  ["wallRun", "Wall run", "Sprint beside a wall while in the air."],
  ["doubleJump", "Double jump", "Jump again while in the air."],
  ["glide", "Glider", "Open it while falling to glide."],
  ["ledge", "Ledge climb", "Catch a reachable edge and jump to climb."],
  ["charge", "Charge jump", "Hold on the ground and release to launch."],
];

const qualities = ["low", "standard", "high"];
const frameRates = [30, 60, 120, 0];
const keyCode =
  /^(Key[A-Z]|Digit[0-9]|Arrow(Up|Down|Left|Right)|Shift(Left|Right)|Space|Backquote|Bracket(Left|Right)|Semicolon|Quote|Comma|Period|Slash|Backslash|Minus|Equal)$/;
const storageKey = "nyu-game-settings";

export function keyLabel(code) {
  const names = {
    ShiftLeft: "Shift",
    ShiftRight: "Right Shift",
    Space: "Space",
    Backquote: "`",
  };
  return names[code] ?? code.replace(/^(Key|Digit|Arrow)/, "");
}

export function normalizeName(value) {
  return typeof value === "string"
    ? value.trim().replace(/\s+/g, " ").slice(0, 24)
    : "";
}

export function loadGameSettings(storage = globalThis.localStorage) {
  let saved = {};
  try {
    saved = JSON.parse(storage?.getItem(storageKey) ?? "{}") ?? {};
  } catch {
    // The game still works when browser storage is unavailable.
  }
  const bindings = {};
  const used = new Set();
  for (const [code] of gameKeys) {
    const next = saved.bindings?.[code] ?? code;
    if (keyCode.test(next) && !used.has(next)) {
      bindings[code] = next;
      used.add(next);
    }
  }
  const defaults = Object.fromEntries(gameKeys.map(([code]) => [code, code]));
  const settings = {
    bindings:
      Object.keys(bindings).length === gameKeys.length ? bindings : defaults,
    abilities: Object.fromEntries(
      gameAbilities.map(([id]) => [id, saved.abilities?.[id] === true]),
    ),
    view: ["follow", "close", "wide", "overhead", "firstPerson"].includes(
      saved.view,
    )
      ? saved.view
      : "follow",
    sensitivity: Number.isFinite(saved.sensitivity)
      ? Math.max(0.35, Math.min(2.5, saved.sensitivity))
      : 1,
    quality: qualities.includes(saved.quality) ? saved.quality : "standard",
    frameRate: frameRates.includes(saved.frameRate) ? saved.frameRate : 0,
    northUp: saved.northUp !== false,
    showFps: saved.showFps === true,
    showPlayers: saved.showPlayers !== false,
    name: normalizeName(saved.name),
    appearance: saved.appearance ?? {},
  };
  try {
    if (!settings.appearance.shirt) {
      const shirt = storage?.getItem("nyu-shirt");
      if (shirt) settings.appearance = { ...settings.appearance, shirt };
    }
  } catch {
    // A saved shirt is optional.
  }
  return settings;
}

export function storeGameSettings(settings, storage = globalThis.localStorage) {
  try {
    storage?.setItem(storageKey, JSON.stringify(settings));
  } catch {
    // Keep the current settings for this visit.
  }
}

export function rebind(settings, action, code) {
  if (!keyCode.test(code) || !(action in settings.bindings)) return false;
  const previous = settings.bindings[action];
  const other = Object.keys(settings.bindings).find(
    (name) => settings.bindings[name] === code,
  );
  if (other) settings.bindings[other] = previous;
  settings.bindings[action] = code;
  return true;
}
