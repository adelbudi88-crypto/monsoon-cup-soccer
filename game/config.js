// Monsoon Cup — the one rulebook every other file plays by.
// 5v5 street soccer, one 120-second half, most goals wins.

export function kickoffRules() {
  return Object.freeze({
    width: 1280,
    height: 720,
    // Pitch rectangle inside the canvas; stands and boards live around it.
    pitch: { x: 48, y: 96, w: 1184, h: 528 },
    goalDepth: 34,
    goalMouth: 150,
    matchSeconds: 120,
    teamSize: 5,
    playerRadius: 13,
    ballRadius: 8,
    walkSpeed: 168,
    sprintSpeed: 238,
    // Ball damping per second (exponential). 0.9 keeps a shot dangerous
    // across the box while a pass still slows enough to trap.
    ballDamping: 0.9,
    passSpeed: 540,
    shotSpeed: 660,
    maxShotPower: 1,
    staminaMax: 100,
    sprintDrain: 26,
    staminaRecover: 9,
    tiredBelow: 25,
    tiredFactor: 0.62,
    pressRadius: 60,
    stealRadius: 15,
    stealHoldSeconds: 0.4,
    goalBannerSeconds: 1.6,
    kickoffPauseSeconds: 1.2,
    home: { name: 'MONSOON', short: 'MON', kit: '#ffd60a', trim: '#7a5c00', text: '#3d2f00' },
    away: { name: 'PADDY', short: 'PAD', kit: '#2f7bff', trim: '#0b2f6b', text: '#eaf2ff' },
  });
}

export const CONFIG = kickoffRules();

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(value, low, high) {
  return value < low ? low : value > high ? high : value;
}

export function distance(ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  return Math.sqrt(dx * dx + dy * dy);
}
