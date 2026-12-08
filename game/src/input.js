// input.js — keyboard and mouse state, nothing else.
// One job: remember which keys are down and where the mouse clicked.

export function createInputState(canvas) {
  const input = {
    keys: new Set(),
    mouseX: 0,
    mouseY: 0,
    // A click the game has not consumed yet: { x, y } in canvas pixels, or null.
    click: null,
    // True while the shoot key is held, so the game can charge a shot.
    shootHeld: false,
    // True on the frame the shoot key was released, so the game can fire.
    shootReleased: false,
    sprintHeld: false,
    // True on the frame Enter or a click asked the match to start / restart.
    startPressed: false,
  };

  const MOVE_KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];

  window.addEventListener('keydown', (event) => {
    if (MOVE_KEYS.includes(event.code) || event.code === 'Space') event.preventDefault();
    if (event.repeat) return;
    input.keys.add(event.code);
    if (event.code === 'Space') input.shootHeld = true;
    if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') input.sprintHeld = true;
    if (event.code === 'Enter' || event.code === 'KeyR') input.startPressed = true;
  });

  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.code);
    if (event.code === 'Space') {
      input.shootHeld = false;
      input.shootReleased = true;
    }
    if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') input.sprintHeld = false;
  });

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.mouseY = ((event.clientY - rect.top) / rect.height) * canvas.height;
  });

  canvas.addEventListener('mousedown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    input.mouseX = x;
    input.mouseY = y;
    input.click = { x, y };
    input.startPressed = true;
  });

  window.addEventListener('blur', () => {
    input.keys.clear();
    input.shootHeld = false;
    input.sprintHeld = false;
  });

  return input;
}

/** The movement direction the player asks for, as a unit vector (or 0, 0). */
export function readMoveDirection(input) {
  let dx = 0;
  let dy = 0;
  if (input.keys.has('KeyA') || input.keys.has('ArrowLeft')) dx -= 1;
  if (input.keys.has('KeyD') || input.keys.has('ArrowRight')) dx += 1;
  if (input.keys.has('KeyW') || input.keys.has('ArrowUp')) dy -= 1;
  if (input.keys.has('KeyS') || input.keys.has('ArrowDown')) dy += 1;
  if (dx === 0 && dy === 0) return { x: 0, y: 0 };
  const length = Math.hypot(dx, dy);
  return { x: dx / length, y: dy / length };
}

/** Clear the one-frame flags after the game has read them. */
export function consumeFrameFlags(input) {
  input.click = null;
  input.shootReleased = false;
  input.startPressed = false;
}
