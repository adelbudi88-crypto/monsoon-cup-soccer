// Monsoon Cup — keyboard and mouse. One action only: KICK.
// Space tap = pass, Space hold = charge a shot, click = shoot at the cursor.

export function trackKickInput(canvas) {
  const input = {
    up: false,
    down: false,
    left: false,
    right: false,
    sprint: false,
    space: false,
    spaceDownAt: 0,
    spaceTap: false,
    mouse: { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 },
    anyKey: false,
  };

  const keyMap = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
    ShiftLeft: 'sprint', ShiftRight: 'sprint',
  };

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  window.addEventListener('keydown', (event) => {
    const field = keyMap[event.code];
    if (field) {
      input[field] = true;
      input.anyKey = true;
      event.preventDefault();
    }
    if (event.code === 'Space') {
      if (!input.space) {
        input.spaceDownAt = performance.now();
        input.spaceTap = true;
      }
      input.space = true;
      input.anyKey = true;
      event.preventDefault();
    }
  });

  window.addEventListener('keyup', (event) => {
    const field = keyMap[event.code];
    if (field) input[field] = false;
    if (event.code === 'Space') input.space = false;
  });

  canvas.addEventListener('mousemove', (event) => {
    const point = canvasPoint(event);
    input.mouse.x = point.x;
    input.mouse.y = point.y;
  });

  canvas.addEventListener('mousedown', (event) => {
    const point = canvasPoint(event);
    input.mouse.x = point.x;
    input.mouse.y = point.y;
    input.mouse.clicked = true;
    input.mouse.clickX = point.x;
    input.mouse.clickY = point.y;
    input.anyKey = true;
  });

  return input;
}

export function kickDirection(input) {
  let x = 0;
  let y = 0;
  if (input.left) x -= 1;
  if (input.right) x += 1;
  if (input.up) y -= 1;
  if (input.down) y += 1;
  if (x === 0 && y === 0) return null;
  const length = Math.sqrt(x * x + y * y);
  return { x: x / length, y: y / length };
}

export function consumeSpaceTap(input) {
  const tap = input.spaceTap;
  input.spaceTap = false;
  return tap;
}

export function consumeMouseClick(input) {
  const clicked = input.mouse.clicked;
  input.mouse.clicked = false;
  return clicked;
}

export function chargePower(input) {
  if (!input.space) return 0;
  const held = (performance.now() - input.spaceDownAt) / 1000;
  return Math.min(1, held / 0.9);
}
