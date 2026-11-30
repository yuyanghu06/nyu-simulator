/** Desktop mouse capture and touch dragging share the same look control. */
export function createPlayerInput(canvas, { look, zoom, stop, unlocked }) {
  const keys = new Set();
  let active = false;
  let dragging = false;
  let locked = false;
  let jump = false;
  let lastX = 0;
  let lastY = 0;
  const clear = () => {
    keys.clear();
    jump = false;
    dragging = false;
    stop();
  };
  function input(code, down) {
    if (active && down) {
      if (code === "Space" && !keys.has(code)) jump = true;
      keys.add(code);
    } else keys.delete(code);
  }
  function capture() {
    if (!active || !canvas.requestPointerLock || locked) return;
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
  canvas.addEventListener("pointerdown", (event) => {
    if (!active) return;
    canvas.focus({ preventScroll: true });
    if (event.pointerType === "touch" || !canvas.requestPointerLock) {
      dragging = true;
      lastX = event.clientX;
      lastY = event.clientY;
      canvas.setPointerCapture(event.pointerId);
    } else capture();
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!active || !dragging) return;
    look(event.clientX - lastX, event.clientY - lastY);
    lastX = event.clientX;
    lastY = event.clientY;
  });
  for (const event of ["pointerup", "pointercancel", "lostpointercapture"])
    canvas.addEventListener(event, () => {
      dragging = false;
    });
  document.addEventListener?.("mousemove", (event) => {
    if (active && document.pointerLockElement === canvas)
      look(event.movementX, event.movementY);
  });
  document.addEventListener?.("pointerlockchange", () => {
    const wasLocked = locked;
    locked = document.pointerLockElement === canvas;
    if (canvas.dataset) canvas.dataset.mouseCaptured = String(locked);
    if (!locked && wasLocked) {
      clear();
      if (active) unlocked();
    }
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
    if (
      ["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(
        event.code,
      )
    )
      event.preventDefault();
    input(event.code, true);
  });
  window.addEventListener("keyup", (event) => input(event.code, false));
  window.addEventListener("blur", () => {
    clear();
    release();
  });
  return {
    keys,
    input,
    capture,
    clear,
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
