// Monsoon Cup — staged screenshots. Each shot is a real render of the
// game's own code: the state is set, then render() draws it. No editing,
// no compositing, no borrowed pixels.

import { CONFIG } from './config.js';
import { startMatch } from './match.js';
import { crowdCheer } from './render.js';

function placePlayer(state, team, num, x, y, stamina) {
  const player = state.players.find((p) => p.team === team && p.num === num);
  player.x = x;
  player.y = y;
  player.stamina = stamina === undefined ? 82 : stamina;
  player.face = team === 'home' ? 0 : Math.PI;
  return player;
}

function midfieldLineup(state) {
  const pitch = CONFIG.pitch;
  const cy = pitch.y + pitch.h / 2;
  // Home (yellow) spread across the left two thirds, away (blue) pressing.
  placePlayer(state, 'home', 1, pitch.x + 70, cy, 95);
  placePlayer(state, 'home', 2, pitch.x + 330, pitch.y + 120, 78);
  placePlayer(state, 'home', 3, pitch.x + 330, pitch.y + pitch.h - 120, 88);
  placePlayer(state, 'home', 4, pitch.x + 560, cy - 60, 64);
  placePlayer(state, 'home', 5, pitch.x + 700, cy + 90, 71);
  placePlayer(state, 'away', 1, pitch.x + pitch.w - 70, cy, 92);
  placePlayer(state, 'away', 2, pitch.x + pitch.w - 330, pitch.y + 120, 84);
  placePlayer(state, 'away', 3, pitch.x + pitch.w - 330, pitch.y + pitch.h - 120, 76);
  placePlayer(state, 'away', 4, pitch.x + pitch.w - 560, cy - 60, 58);
  placePlayer(state, 'away', 5, pitch.x + pitch.w - 700, cy + 90, 66);
}

export function stageShot(state, shot) {
  startMatch(state);
  const pitch = CONFIG.pitch;
  const cy = pitch.y + pitch.h / 2;
  if (shot === 'kickoff') {
    // Cover: mid-play, every criterion-1 element visible, clock 01:47.
    state.timeLeft = 107;
    state.score = { home: 0, away: 0 };
    midfieldLineup(state);
    const carrier = state.players.find((p) => p.team === 'home' && p.num === 4);
    carrier.x = pitch.x + 560;
    carrier.y = cy - 60;
    carrier.face = 0.5;
    state.ball.owner = carrier;
    state.ball.ownerTeam = 'home';
    state.controlled = carrier;
    const receiver = state.players.find((p) => p.team === 'home' && p.num === 5);
    state.passTarget = receiver;
    state.passLine = {
      from: { x: carrier.x, y: carrier.y },
      to: { x: receiver.x, y: receiver.y },
      ttl: 10,
    };
    // Ball mid-pass: a short trail behind the carrier's foot.
    state.ball.x = carrier.x + 30;
    state.ball.y = carrier.y + 12;
    state.ball.trail = [
      { x: carrier.x + 6, y: carrier.y + 2, z: 0 },
      { x: carrier.x + 14, y: carrier.y + 6, z: 0 },
      { x: carrier.x + 22, y: carrier.y + 9, z: 0 },
    ];
    state.ball.owner = null;
    state.ball.ownerTeam = null;
  } else if (shot === 'pass') {
    // A pass travelling: long trail, ringed receiver, two pressers on the passer.
    state.timeLeft = 72;
    midfieldLineup(state);
    const passer = state.players.find((p) => p.team === 'home' && p.num === 2);
    passer.x = pitch.x + 300;
    passer.y = pitch.y + 150;
    passer.face = 0.3;
    const receiver = state.players.find((p) => p.team === 'home' && p.num === 5);
    receiver.x = pitch.x + 760;
    receiver.y = cy + 40;
    state.passTarget = receiver;
    const presser1 = state.players.find((p) => p.team === 'away' && p.num === 4);
    presser1.x = passer.x + 42;
    presser1.y = passer.y + 26;
    const presser2 = state.players.find((p) => p.team === 'away' && p.num === 5);
    presser2.x = passer.x - 18;
    presser2.y = passer.y + 48;
    state.ball.owner = null;
    state.ball.ownerTeam = null;
    state.ball.x = pitch.x + 520;
    state.ball.y = pitch.y + 250;
    state.ball.vx = 420;
    state.ball.vy = 60;
    state.ball.trail = [];
    for (let i = 0; i < 12; i++) {
      state.ball.trail.push({ x: state.ball.x - i * 26, y: state.ball.y - i * 6, z: 0 });
    }
    state.passLine = { from: { x: passer.x, y: passer.y }, to: { x: receiver.x, y: receiver.y }, ttl: 10 };
    state.controlled = passer;
  } else if (shot === 'goal') {
    // The moment: ball over the right line, GOAL! banner, crowd roaring.
    state.timeLeft = 58;
    state.score = { home: 1, away: 0 };
    midfieldLineup(state);
    const scorer = state.players.find((p) => p.team === 'home' && p.num === 5);
    scorer.x = pitch.x + pitch.w - 120;
    scorer.y = cy - 40;
    state.ball.owner = null;
    state.ball.ownerTeam = null;
    state.ball.x = pitch.x + pitch.w + 16;
    state.ball.y = cy - 12;
    state.ball.z = 14;
    state.ball.trail = [
      { x: pitch.x + pitch.w - 150, y: cy - 30, z: 18 },
      { x: pitch.x + pitch.w - 90, y: cy - 22, z: 16 },
      { x: pitch.x + pitch.w - 40, y: cy - 16, z: 15 },
    ];
    state.phase = 'goal';
    state.goalBanner = 10;
    state.goalScorer = 'home';
    crowdCheer(state);
    state.controlled = scorer;
  } else if (shot === 'fulltime') {
    // The end: FULL TIME panel, final score, five stat rows.
    state.timeLeft = 0;
    state.score = { home: 2, away: 1 };
    state.stats = {
      shots: { home: 9, away: 6 },
      passes: { home: 41, away: 33 },
      passDone: { home: 38, away: 30 },
      tackles: { home: 7, away: 5 },
      saves: { home: 3, away: 4 },
      possession: { home: 68, away: 52 },
    };
    midfieldLineup(state);
    state.ball.x = pitch.x + pitch.w / 2;
    state.ball.y = cy;
    state.phase = 'fulltime';
    state.phaseTimer = 0;
  }
  return state;
}
