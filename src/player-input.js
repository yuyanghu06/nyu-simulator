const movementCodes = [
  "KeyW",
  "KeyA",
  "KeyS",
  "KeyD",
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "ShiftLeft",
  "ShiftRight",
  "Space",
];

/** Desktop mouse capture and touch dragging share the same look control. */
export function createPlayerInput(canvas, { look, zoom, stop, bindings }) {
  const keys = new Set();
  const contacts = new Map();
  const keyboard = new Map();
  let active = false;
  let locked = false;
  let jump = false;
  let analogForward = 0;
  let analogRight = 0;
  const clear = () => {
    keys.clear();
    contacts.clear();
    keyboard.clear();
    jump = false;
    analogForward = analogRight = 0;
    stop();
  };
  function input(code, down) {
    if (active && down) {
      if (code === "Space" && !keys.has(code)) jump = true;
      keys.add(code);
    } else keys.delete(code);
  }
  function capture() {
    const usesTouch = globalThis.matchMedia?.("(pointer: coarse)").matches;
    if (!active || usesTouch || !canvas.requestPointerLock || locked) return;
    canvas.focus({ preventScroll: true });
    try {
      const result = canvas.requestPointerLock();
      result?.catch(() => {});
    } catch {
      // The next world click can retry if the browser denied this gesture.
    }
  }
  function release() {
    if (document.pointerLockElement === canvas) document.exitPointerLock?.();
  }
  function pinch() {
    if (contacts.size !== 2) return 0;
    const [a, b] = contacts.values();
    return Math.hypot(a.x - b.x, a.y - b.y);
  }
  canvas.addEventListener("pointerdown", (event) => {
    if (!active) return;
    canvas.focus({ preventScroll: true });
    if (event.pointerType === "touch" || !canvas.requestPointerLock) {
      contacts.set(event.pointerId, { x: event.clientX, y: event.clientY });
      canvas.setPointerCapture(event.pointerId);
    } else capture();
  });
  canvas.addEventListener("pointermove", (event) => {
    const last = contacts.get(event.pointerId);
    if (!active || !last) return;
    const priorPinch = pinch();
    const dx = event.clientX - last.x;
    const dy = event.clientY - last.y;
    last.x = event.clientX;
    last.y = event.clientY;
    if (contacts.size === 2) zoom((priorPinch - pinch()) * 2.5);
    else if (contacts.size === 1) look(dx, dy);
  });
  for (const event of ["pointerup", "pointercancel", "lostpointercapture"])
    canvas.addEventListener(event, ({ pointerId }) => {
      if (pointerId == null) contacts.clear();
      else contacts.delete(pointerId);
    });
  document.addEventListener?.("mousemove", (event) => {
    if (active && document.pointerLockElement === canvas)
      look(event.movementX, event.movementY);
  });
  document.addEventListener?.("pointerlockchange", () => {
    const wasLocked = locked;
    locked = document.pointerLockElement === canvas;
    if (canvas.dataset) canvas.dataset.mouseCaptured = String(locked);
    if (!locked && wasLocked) clear();
  });
  canvas.addEventListener("contextmenu", (event) => event.preventDefault());
  canvas.addEventListener(
    "wheel",
    (event) => {
      if (!active) return;
      event.preventDefault();
      zoom(event.deltaY);
    },
    { passive: false },
  );
  window.addEventListener("keydown", (event) => {
    if (!active || /INPUT|SELECT|TEXTAREA/.test(event.target.tagName)) return;
    if (event.repeat || keyboard.has(event.code)) return;
    const mapped = bindings() ?? {};
    const assigned = Object.keys(mapped).find(
      (code) => mapped[code] === event.code,
    );
    const canonical = assigned ?? (mapped[event.code] ? undefined : event.code);
    if (!movementCodes.includes(canonical)) return;
    event.preventDefault();
    keyboard.set(event.code, canonical);
    input(canonical, true);
  });
  window.addEventListener("keyup", (event) => {
    const canonical = keyboard.get(event.code);
    if (!canonical) return;
    keyboard.delete(event.code);
    input(canonical, false);
  });
  window.addEventListener("blur", () => {
    clear();
    release();
  });
  return {
    keys,
    input,
    capture,
    clear,
    setAnalog(right, forward) {
      if (!active) return;
      analogRight = Math.min(1, Math.max(-1, right));
      analogForward = Math.min(1, Math.max(-1, forward));
    },
    axes() {
      return [
        Math.min(
          1,
          Math.max(
            -1,
            Number(keys.has("KeyW") || keys.has("ArrowUp")) -
              Number(keys.has("KeyS") || keys.has("ArrowDown")) +
              analogForward,
          ),
        ),
        Math.min(
          1,
          Math.max(
            -1,
            Number(keys.has("KeyD")) - Number(keys.has("KeyA")) + analogRight,
          ),
        ),
      ];
    },
    consumeJump() {
      const value = jump;
      jump = false;
      return value;
    },
    setActive(value) {
      active = value;
      clear();
      if (!active) release();
    },
  };
}
