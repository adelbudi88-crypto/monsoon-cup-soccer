// Monsoon Cup — shots: stage the four screenshot scenes.
// Each scene is a fixed, deterministic setup (?shot=kickoff|pass|goal|fulltime):
// a real state of the same game, frozen for the camera.

import { PITCH, PASS } from './config.js';
import { endMatch, recordGoal } from './match.js';

export function stageShot(state, name) {
  if (name === 'kickoff') stageKickoff(state);
  else if (name === 'pass') stagePass(state);
  else if (name === 'goal') stageGoal(state);
  else if (name === 'fulltime') stageFulltime(state);
}

function place(state, team, role, x, y) {
  const p = state.players.find((q) => q.team === team && q.role === role);
  p.x = x; p.y = y; p.vx = 0; p.vy = 0;
  p.homeX = x; p.homeY = y;
  return p;
}

function stageKickoff(state) {
  // Mid-play at 01:47: a pass travelling to the forward, two foes pressing
  // the passer, receiver ringed, scoreboard 0-0, control strip below.
  state.time = 13;
  state.clock = 107;
  state.score = { monsoon: 0, paddy: 0 };
  const passer = place(state, 'monsoon', 'MF', 560, 300);
  const receiver = place(state, 'monsoon', 'FW', 800, 330);
  place(state, 'monsoon', 'DF', 420, 210);
  place(state, 'monsoon', 'DF', 430, 500);
  place(state, 'monsoon', 'GK', 102, 360);
  place(state, 'paddy', 'MF', 606, 336);
  place(state, 'paddy', 'DF', 592, 268);
  place(state, 'paddy', 'DF', 940, 470);
  place(state, 'paddy', 'FW', 900, 300);
  place(state, 'paddy', 'GK', 1178, 360);
  passer.faceX = 1; passer.faceY = 0.1;
  state.carrier = null;
  state.ball.x = 664; state.ball.y = 313; state.ball.z = 6;
  state.ball.vx = 520; state.ball.vy = 55; state.ball.vz = 40;
  state.ball.isShot = false;
  state.ball.trail = trailLine(560, 300, 664, 313, 12);
  state.passTarget = { player: receiver, team: 'monsoon', until: state.time + PASS.window, fromX: 560, fromY: 300 };
  state.passLabelUntil = state.time + 0.9;
  state.phase = 'play';
}

function stagePass(state) {
  // A pass in full flight: long trail, ringed receiver, PASS tag, two foes
  // pressing the passer, four-plus stamina bars in view.
  state.time = 48;
  state.clock = 72;
  state.score = { monsoon: 0, paddy: 0 };
  const passer = place(state, 'monsoon', 'MF', 520, 330);
  const receiver = place(state, 'monsoon', 'FW', 830, 290);
  place(state, 'monsoon', 'DF', 380, 220);
  place(state, 'monsoon', 'DF', 390, 510);
  place(state, 'monsoon', 'GK', 102, 360);
  place(state, 'paddy', 'MF', 566, 352);
  place(state, 'paddy', 'DF', 552, 290);
  place(state, 'paddy', 'DF', 950, 480);
  place(state, 'paddy', 'FW', 880, 260);
  place(state, 'paddy', 'GK', 1178, 360);
  passer.faceX = 1; passer.faceY = -0.1;
  state.carrier = null;
  state.ball.x = 742; state.ball.y = 300; state.ball.z = 8;
  state.ball.vx = 530; state.ball.vy = -60; state.ball.vz = 20;
  state.ball.isShot = false;
  state.ball.trail = trailLine(520, 330, 742, 300, 18);
  state.passTarget = { player: receiver, team: 'monsoon', until: state.time + PASS.window, fromX: 520, fromY: 330 };
  state.passLabelUntil = state.time + 0.9;
  state.phase = 'play';
}

function stageGoal(state) {
  // The moment: ball over the line, GOAL! banner, crowd reacting, 1-0.
  state.time = 62;
  state.clock = 58;
  state.score = { monsoon: 0, paddy: 0 };
  place(state, 'monsoon', 'FW', 1150, 352);
  place(state, 'monsoon', 'MF', 980, 300);
  place(state, 'monsoon', 'DF', 700, 240);
  place(state, 'monsoon', 'DF', 700, 480);
  place(state, 'monsoon', 'GK', 102, 360);
  place(state, 'paddy', 'GK', 1186, 352);
  place(state, 'paddy', 'DF', 1080, 300);
  place(state, 'paddy', 'DF', 1050, 430);
  place(state, 'paddy', 'MF', 900, 380);
  place(state, 'paddy', 'FW', 820, 300);
  state.carrier = null;
  state.ball.x = PITCH.x + PITCH.w + 4;
  state.ball.y = 352;
  state.ball.z = 12;
  state.ball.vx = 300; state.ball.vy = 10; state.ball.vz = 0;
  state.ball.isShot = true;
  state.ball.trail = trailLine(1000, 330, PITCH.x + PITCH.w + 4, 352, 14);
  recordGoal(state, 'monsoon');
  state.ball.x = PITCH.x + PITCH.w + 4;
  state.ball.y = 352;
  state.ball.z = 12;
  state.ball.trail = trailLine(1000, 330, PITCH.x + PITCH.w + 4, 352, 14);
  state.phase = 'goal';
}

function stageFulltime(state) {
  // Full time 3-2 with a full stats table: the match can end.
  state.time = 120;
  state.clock = 0;
  state.score = { monsoon: 3, paddy: 2 };
  state.stats.shots = { monsoon: 14, paddy: 11 };
  state.stats.passes = {
    monsoon: { tried: 22, ok: 19 },
    paddy: { tried: 19, ok: 16 },
  };
  state.stats.possession = { monsoon: 65, paddy: 55 };
  state.stats.tackles = { monsoon: 9, paddy: 7 };
  state.stats.saves = { monsoon: 5, paddy: 4 };
  endMatch(state);
}

function trailLine(x0, y0, x1, y1, n) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    pts.push({ x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t, z: 0 });
  }
  return pts.reverse();
}
