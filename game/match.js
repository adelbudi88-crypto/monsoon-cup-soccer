// Monsoon Cup — match: clock, goals, kickoffs, full time.
// One 120-second half. Most goals wins. Kickoff resets after every goal.

import { MATCH_SECONDS, PITCH, TEAM_HOME, TEAM_AWAY, kickoffSpots, seededRandom } from './config.js';

export function endMatch(state) {
  state.phase = 'fulltime';
  state.clock = 0;
  state.banner = null;
  state.ball.vx = 0; state.ball.vy = 0; state.ball.vz = 0;
  state.carrier = null;
  state.passTarget = null;
}

export function startMatch(state, seed) {
  state.seed = seed;
  state.rng = seededRandom(seed);
  state.time = 0;
  state.clock = MATCH_SECONDS;
  state.phase = 'play';
  state.score = { monsoon: 0, paddy: 0 };
  state.banner = null;
  state.bannerUntil = 0;
  state.kickoffUntil = 0;
  state.carrier = null;
  state.passTarget = null;
  state.passLabelUntil = 0;
  state.power = 0;
  state.stats = {
    shots: { monsoon: 0, paddy: 0 },
    passes: { monsoon: { tried: 0, ok: 0 }, paddy: { tried: 0, ok: 0 } },
    tackles: { monsoon: 0, paddy: 0 },
    saves: { monsoon: 0, paddy: 0 },
    possession: { monsoon: 0, paddy: 0 },
  };
  state.events = [];
  state.players = [];
  for (const [team, spots] of [[TEAM_HOME, kickoffSpots('home')], [TEAM_AWAY, kickoffSpots('away')]]) {
    spots.forEach((s, i) => {
      state.players.push({
        team: team.key, role: s.role, num: i + 1,
        x: s.x, y: s.y, vx: 0, vy: 0,
        dir: team.attack, faceX: team.attack, faceY: 0,
        stamina: 100, sprinting: false,
        tackleHold: 0, tackleCooldown: 0, thinkAt: 0, shotAt: 0,
        homeX: s.x, homeY: s.y,
      });
    });
  }
  state.ball = {
    x: PITCH.x + PITCH.w / 2, y: PITCH.y + PITCH.h / 2, z: 0,
    vx: 0, vy: 0, vz: 0, trail: [], lastTouch: 'monsoon', isShot: false,
  };
  // Home forward takes the kickoff and holds it briefly before deciding.
  state.carrier = state.players.find((p) => p.team === 'monsoon' && p.role === 'FW');
  state.carrier.thinkAt = 0.6;
  state.crowd.excite = 0;
  state.confetti = [];
}

export function tickClock(state, dt) {
  if (state.phase === 'goal') {
    if (state.time >= state.bannerUntil) resetKickoff(state, state.lastScorerAgainst);
    return;
  }
  if (state.phase !== 'play') return;
  state.clock -= dt;
  if (state.clock <= 0) {
    state.clock = 0;
    endMatch(state);
  }
}

export function recordGoal(state, teamKey) {
  state.score[teamKey]++;
  const other = teamKey === 'monsoon' ? 'paddy' : 'monsoon';
  state.lastScorerAgainst = other;
  state.phase = 'goal';
  state.banner = 'GOAL!';
  state.bannerUntil = state.time + 1.4;
  state.crowd.excite = 1;
  state.events.push({ type: 'goal', team: teamKey, at: Math.round(state.clock) });
  spawnConfetti(state);
  // Reset the ball; kickoff follows when the banner ends.
  state.ball.vx = 0; state.ball.vy = 0; state.ball.vz = 0;
  state.carrier = null;
  state.passTarget = null;
}

export function resetKickoff(state, concedingTeam) {
  // Conceding team kicks off from the centre.
  for (const p of state.players) {
    p.x = p.homeX; p.y = p.homeY; p.vx = 0; p.vy = 0;
    p.stamina = Math.min(100, p.stamina + 8);
  }
  state.ball.x = PITCH.x + PITCH.w / 2;
  state.ball.y = PITCH.y + PITCH.h / 2;
  state.ball.z = 0; state.ball.vx = 0; state.ball.vy = 0; state.ball.vz = 0;
  state.ball.trail = [];
  state.ball.lastTouch = concedingTeam;
  state.carrier = state.players.find((p) => p.team === concedingTeam && p.role === 'FW');
  state.phase = 'play';
  state.banner = null;
  state.crowd.excite = 0.35;
}

export function fulltimeStats(state) {
  const s = state.stats;
  const acc = (t) => {
    const p = s.passes[t];
    return p.tried === 0 ? 0 : Math.round((100 * p.ok) / p.tried);
  };
  const possTotal = Math.max(1, s.possession.monsoon + s.possession.paddy);
  const poss = (t) => Math.round((100 * s.possession[t]) / possTotal);
  return [
    { label: 'Shots', home: s.shots.monsoon, away: s.shots.paddy },
    { label: 'Passes', home: s.passes.monsoon.tried, away: s.passes.paddy.tried },
    { label: 'Pass accuracy', home: acc('monsoon') + '%', away: acc('paddy') + '%' },
    { label: 'Possession', home: poss('monsoon') + '%', away: poss('paddy') + '%' },
    { label: 'Tackles', home: s.tackles.monsoon, away: s.tackles.paddy },
    { label: 'Saves', home: s.saves.monsoon, away: s.saves.paddy },
  ];
}

function spawnConfetti(state) {
  const rng = state.rng;
  const gx = state.score.monsoon > state.score.paddy
    ? PITCH.x + PITCH.w - 30 : PITCH.x + 30;
  for (let i = 0; i < 90; i++) {
    state.confetti.push({
      x: gx + (rng() - 0.5) * 220,
      y: PITCH.y + 40 + rng() * 420,
      vx: (rng() - 0.5) * 120, vy: -40 - rng() * 120,
      color: ['#FFD21F', '#2E6BFF', '#FF5FA2', '#37C871', '#FFFFFF'][i % 5],
      life: 1.2 + rng() * 0.8,
    });
  }
}

export function stepConfetti(state, dt) {
  for (const c of state.confetti) {
    c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 260 * dt; c.life -= dt;
  }
  state.confetti = state.confetti.filter((c) => c.life > 0);
}

export function crowdCalm(state, dt) {
  state.crowd.excite = Math.max(0, state.crowd.excite - dt * 0.25);
}
