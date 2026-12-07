// Monsoon Cup — input: keyboard + mouse, one KICK action.
// Space tap = pass, Space hold + release = shoot (power 0-100%),
// mouse click = shoot toward the cursor. WASD/arrows move, Shift sprints.

export function kickCommand(input) {
  // Read the current intent from raw input state. Called once per tick.
  const k = input.keys;
  let mx = 0, my = 0;
  if (k.has('KeyA') || k.has('ArrowLeft')) mx -= 1;
  if (k.has('KeyD') || k.has('ArrowRight')) mx += 1;
  if (k.has('KeyW') || k.has('ArrowUp')) my -= 1;
  if (k.has('KeyS') || k.has('ArrowDown')) my += 1;
  const len = Math.hypot(mx, my) || 1;
  return {
    mx: mx / len, my: my / len, moving: mx !== 0 || my !== 0,
    sprint: k.has('ShiftLeft') || k.has('ShiftRight'),
    passTap: input.passQueued,
    shoot: input.shootQueued, // null | { power, x, y } — release or click
    aimX: input.mouse.x, aimY: input.mouse.y,
  };
}

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    mouse: { x: 640, y: 360, clicked: false, clickX: 0, clickY: 0 },
    charging: false,
    charge: 0, // seconds Space has been held
    passQueued: false,
    shootQueued: null,
  };

  function canvasPoint(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (canvas.width / r.width),
      y: (e.clientY - r.top) * (canvas.height / r.height),
    };
  }

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
      e.preventDefault();
      if (!e.repeat && !input.charging) {
        input.charging = true;
        input.charge = 0;
      }
      input.keys.add('Space');
      return;
    }
    input.keys.add(e.code);
  });

  window.addEventListener('keyup', (e) => {
    input.keys.delete(e.code);
    if (e.code === 'Space' && input.charging) {
      input.charging = false;
      // A quick tap is a pass; a hold is a shot with the charged power.
      if (input.charge < 0.18) input.passQueued = true;
      else input.shootQueued = { power: Math.min(1, 0.35 + input.charge), x: null, y: null };
      input.charge = 0;
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    const p = canvasPoint(e);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
  });

  canvas.addEventListener('pointerdown', (e) => {
    const p = canvasPoint(e);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
    input.mouse.clicked = true;
    input.mouse.clickX = p.x;
    input.mouse.clickY = p.y;
    // Click shoots toward the cursor, using any charge built up, else 0.7.
    const power = input.charging ? Math.min(1, 0.35 + input.charge) : 0.7;
    input.shootQueued = { power, x: p.x, y: p.y };
    input.charging = false;
    input.charge = 0;
  });

  window.addEventListener('blur', () => {
    input.keys.clear();
    input.charging = false;
    input.charge = 0;
  });

  return input;
}

export function tickCharge(input, dt) {
  if (input.charging) input.charge = Math.min(1.2, input.charge + dt);
}

export function consumeKicks(input) {
  // Clear one-shot flags after the tick has used them.
  input.passQueued = false;
  input.shootQueued = null;
  input.mouse.clicked = false;
}
