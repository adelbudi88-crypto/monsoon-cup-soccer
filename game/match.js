// Monsoon Cup — the match itself: clock, goals, kickoff, full time.
// One rule: most goals in 120 seconds wins.

import { CONFIG } from './config.js';

function formationSpots(team) {
  const pitch = CONFIG.pitch;
  const cx = pitch.x + pitch.w / 2;
  const cy = pitch.y + pitch.h / 2;
  // Home attacks right, away attacks left. Spots are [x, y] fractions.
  const home = [
    [0.06, 0.5], // goalkeeper
    [0.28, 0.22], [0.28, 0.78], // defenders
    [0.45, 0.35], [0.45, 0.65], // midfielders
  ];
  const away = [
    [0.94, 0.5],
    [0.72, 0.22], [0.72, 0.78],
    [0.55, 0.35], [0.55, 0.65],
  ];
  const spots = team === 'home' ? home : away;
  return spots.map(([fx, fy]) => ({
    x: pitch.x + fx * pitch.w,
    y: pitch.y + fy * pitch.h,
    hx: pitch.x + fx * pitch.w,
    hy: pitch.y + fy * pitch.h,
  }));
}

export function startMatch(state) {
  state.timeLeft = CONFIG.matchSeconds;
  state.phase = 'play';
  state.phaseTimer = 0;
  state.score = { home: 0, away: 0 };
  state.stats = {
    shots: { home: 0, away: 0 },
    passes: { home: 0, away: 0 },
    passDone: { home: 0, away: 0 },
    tackles: { home: 0, away: 0 },
    saves: { home: 0, away: 0 },
    possession: { home: 0, away: 0 },
  };
  state.goalBanner = 0;
  state.goalScorer = null;
  state.power = 0;
  state.charging = false;
  state.passLine = null;
  state.passTarget = null;
  state.passTargetTtl = 0;
  state.crowdExcite = 0;
  state.tick = 0;
  state.players = [];
  for (const team of ['home', 'away']) {
    const spots = formationSpots(team);
    spots.forEach((spot, i) => {
      state.players.push({
        team,
        role: i === 0 ? 'gk' : 'field',
        num: i + 1,
        x: spot.x,
        y: spot.y,
        hx: spot.hx,
        hy: spot.hy,
        vx: 0,
        vy: 0,
        stamina: CONFIG.staminaMax,
        face: team === 'home' ? 0 : Math.PI,
        pressHold: 0,
        cool: 0,
      });
    });
  }
  state.ball = {
    x: CONFIG.pitch.x + CONFIG.pitch.w / 2,
    y: CONFIG.pitch.y + CONFIG.pitch.h / 2,
    vx: 0,
    vy: 0,
    z: 0,
    vz: 0,
    trail: [],
    owner: null,
    ownerTeam: null,
    lastTouch: 'home',
  };
  // Home kicks off: centre forward starts on the ball.
  const kicker = state.players.find((p) => p.team === 'home' && p.num === 4);
  kicker.x = state.ball.x - 18;
  kicker.y = state.ball.y;
  state.ball.owner = kicker;
  state.ball.ownerTeam = 'home';
  state.controlled = kicker;
  state.kickoffTeam = 'home';
}

export function endMatch(state) {
  state.phase = 'fulltime';
  state.phaseTimer = 0;
  state.timeLeft = 0;
  state.ball.owner = null;
  state.ball.ownerTeam = null;
  state.passLine = null;
}

export function tickMatchClock(state, dt) {
  if (state.phase !== 'play') return;
  state.timeLeft -= dt;
  if (state.timeLeft <= 0) {
    endMatch(state);
  }
}

export function scoreGoal(state, team) {
  state.score[team] += 1;
  state.goalScorer = team;
  state.goalBanner = CONFIG.goalBannerSeconds;
  state.phase = 'goal';
  state.phaseTimer = 0;
  state.crowdExcite = 1;
  state.ball.owner = null;
  state.ball.ownerTeam = null;
  state.passLine = null;
  state.power = 0;
  state.charging = false;
}

export function resetKickoff(state) {
  const conceding = state.goalScorer === 'home' ? 'away' : 'home';
  const spots = { home: formationSpots('home'), away: formationSpots('away') };
  state.players.forEach((player) => {
    const spot = spots[player.team][player.num - 1];
    player.x = spot.x;
    player.y = spot.y;
    player.vx = 0;
    player.vy = 0;
    player.stamina = CONFIG.staminaMax;
    player.pressHold = 0;
    player.cool = 0;
  });
  state.ball.x = CONFIG.pitch.x + CONFIG.pitch.w / 2;
  state.ball.y = CONFIG.pitch.y + CONFIG.pitch.h / 2;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.z = 0;
  state.ball.vz = 0;
  state.ball.trail = [];
  const kicker = state.players.find((p) => p.team === conceding && p.num === 4);
  kicker.x = state.ball.x - 18;
  kicker.y = state.ball.y;
  state.ball.owner = kicker;
  state.ball.ownerTeam = conceding;
  state.controlled = kicker;
  state.kickoffTeam = conceding;
  state.phase = 'kickoff';
  state.phaseTimer = 0;
  state.goalBanner = 0;
  state.goalScorer = null;
}

export function matchClockText(state) {
  const total = Math.max(0, Math.ceil(state.timeLeft));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return String(minutes).padStart(2, '0') + ':' + String(seconds).padStart(2, '0');
}
