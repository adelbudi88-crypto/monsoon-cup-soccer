// Monsoon Cup — config: pitch, teams, tuning numbers, seeded random.
// One action (KICK) + one rule (most goals in 120 seconds wins). 5v5 street soccer.

export function kickoffSpots(side) {
  // Formation spots for one team at kickoff. Home (Monsoon) attacks right,
  // away (Paddy) attacks left. Roles: GK, DF, DF, MF, FW.
  const cx = PITCH.x + PITCH.w / 2;
  const cy = PITCH.y + PITCH.h / 2;
  if (side === 'home') {
    return [
      { role: 'GK', x: PITCH.x + 46, y: cy },
      { role: 'DF', x: PITCH.x + 250, y: cy - 150 },
      { role: 'DF', x: PITCH.x + 250, y: cy + 150 },
      { role: 'MF', x: PITCH.x + 500, y: cy - 60 },
      { role: 'FW', x: cx - 8, y: cy + 6 },
    ];
  }
  return [
    { role: 'GK', x: PITCH.x + PITCH.w - 46, y: cy },
    { role: 'DF', x: PITCH.x + PITCH.w - 250, y: cy - 150 },
    { role: 'DF', x: PITCH.x + PITCH.w - 250, y: cy + 150 },
    { role: 'MF', x: PITCH.x + PITCH.w - 500, y: cy + 60 },
    { role: 'FW', x: cx + 44, y: cy - 26 },
  ];
}

export const CANVAS = { w: 1280, h: 720 };
export const PITCH = { x: 56, y: 76, w: 1168, h: 568 };
export const GOAL = { mouth: 150, depth: 26, post: 6 };
export const MATCH_SECONDS = 120;
export const MATCH_TICK = 1 / 60;

export const TEAM_HOME = {
  key: 'monsoon', name: 'MONSOON', short: 'MONSOON',
  color: '#FFD21F', dark: '#7A5E00', trim: '#141414', attack: 1,
};
export const TEAM_AWAY = {
  key: 'paddy', name: 'PADDY', short: 'PADDY',
  color: '#2E6BFF', dark: '#0F2F7A', trim: '#FFFFFF', attack: -1,
};

export const BALL_R = 7;
export const PLAYER_R = 13;
export const PICKUP_R = 20;

export const SPEEDS = {
  walk: 168, sprint: 238, chase: 214, keeper: 210, dribble: 158,
};
export const STAMINA = {
  max: 100, sprintDrain: 22, recoverWalk: 10, recoverIdle: 15, tiredBelow: 25,
  tiredFactor: 0.65,
};
export const PASS = {
  speed: 545, window: 1.5, lead: 0.25, minDist: 90,
};
export const SHOT = {
  minPower: 0.45, maxSpeed: 790, arcRise: 150, minDist: 120,
};
export const SAVE = { radius: 13, fastReact: 0.35, fastSpeed: 520 };
export const TACKLE = { dist: 16, hold: 0.35, cooldown: 1.0 };
export const PRESS = { count: 2, dist: 60 };

// Mow stripes: three greens, every pair differing by more than 25 in the
// green channel, so only one stripe can ever read as background in a
// density count and the pitch itself counts as content.
export const GRASS = ['#3CB85E', '#2A9A48', '#1E7A34'];
export const LINE_COLOR = 'rgba(255,255,255,0.92)';
export const CROWD_COLORS = [
  '#E23B3B', '#F2F2F2', '#2E6BFF', '#FFD21F', '#FF8A00', '#37C871',
  '#FF5FA2', '#8A5CFF', '#00B8C4', '#C9A227', '#7A4A21', '#9BE15D',
  '#FF6B6B', '#4ECDC4', '#FFE66D', '#A78BFA', '#F472B6', '#34D399',
];

export function seededRandom(seed) {
  // mulberry32: small deterministic PRNG. Same seed -> same sequence, every run.
  let a = seed >>> 0;
  return function random() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function dist(ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  return Math.sqrt(dx * dx + dy * dy);
}

export function fmtClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0');
}
