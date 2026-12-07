// Monsoon Cup — main: boot, game loop, headless sim, screenshot staging.
// Modes by URL: ?sim=1&seed=N runs a full 120-second match synchronously
// and writes JSON to #sim-result; ?shot=<name> stages one frozen scene and
// renders it once; otherwise the game plays live with keyboard + mouse.

import { MATCH_SECONDS } from './config.js';
import { createInput, kickCommand, tickCharge, consumeKicks } from './input.js';
import { startMatch, tickClock, stepConfetti, crowdCalm } from './match.js';
import { updateTeams } from './teams.js';
import { stepBall } from './physics.js';
import { render } from './render.js';
import { stageShot } from './shots.js';

export function kickoffMatch(canvas) {
  const ctx = canvas.getContext('2d');
  const params = new URLSearchParams(location.search);
  const seed = Number(params.get('seed') || 1);
  const state = newState();
  window.__monsoon = state;
  window.__monsoonErrors = [];
  window.addEventListener('error', (e) => window.__monsoonErrors.push(String(e.message)));
  window.addEventListener('unhandledrejection', (e) => window.__monsoonErrors.push('rejection: ' + String(e.reason)));
  startMatch(state, seed);

  if (params.get('sim') === '1') {
    runSim(state, seed);
    return state;
  }
  const shot = params.get('shot');
  if (shot) {
    stageShot(state, shot);
    render(ctx, state);
    return state;
  }

  const input = createInput(canvas);
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    state.time += dt;
    tickCharge(input, dt);
    const cmd = kickCommand(input);
    state.power = input.charging ? Math.min(1, input.charge) : 0;
    if (state.phase === 'fulltime' && cmd.passTap) {
      startMatch(state, state.seed);
    } else {
      updateTeams(state, dt, cmd, 'monsoon');
      stepBall(state, dt);
      tickClock(state, dt);
      if (state.carrier && state.phase === 'play') state.stats.possession[state.carrier.team] += dt;
      stepConfetti(state, dt);
      crowdCalm(state, dt);
    }
    consumeKicks(input);
    render(ctx, state);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return state;
}

function newState() {
  return {
    seed: 1, rng: null, time: 0, clock: MATCH_SECONDS, phase: 'play',
    score: { monsoon: 0, paddy: 0 },
    banner: null, bannerUntil: 0, lastScorerAgainst: 'paddy',
    carrier: null, passTarget: null, passLabelUntil: 0, power: 0,
    stats: null, events: [], players: [], ball: null,
    crowd: { excite: 0, dots: null }, confetti: [],
  };
}

function runSim(state, seed) {
  const pre = document.getElementById('sim-result');
  try {
    const dt = 1 / 60;
    let steps = 0;
    // Clock pauses during goal banners, so run until full time (cap 200 s).
    for (let i = 0; i < 12000 && state.phase !== 'fulltime'; i++) {
      state.time += dt;
      steps++;
      updateTeams(state, dt, null, null);
      stepBall(state, dt);
      tickClock(state, dt);
      if (state.carrier && state.phase === 'play') state.stats.possession[state.carrier.team] += dt;
      stepConfetti(state, dt);
      crowdCalm(state, dt);
    }
    const s = state.stats;
    const acc = (t) => {
      const p = s.passes[t];
      return p.tried === 0 ? 0 : Math.round((100 * p.ok) / p.tried);
    };
    const result = {
      seed, mode: 'sim', steps, phase: state.phase, clock: state.clock,
      score: state.score,
      shots: s.shots,
      passes: {
        monsoon: { tried: s.passes.monsoon.tried, ok: s.passes.monsoon.ok, acc: acc('monsoon') },
        paddy: { tried: s.passes.paddy.tried, ok: s.passes.paddy.ok, acc: acc('paddy') },
      },
      saves: s.saves,
      tackles: s.tackles,
      possession: {
        monsoon: Math.round(s.possession.monsoon),
        paddy: Math.round(s.possession.paddy),
      },
      events: state.events,
      errors: window.__monsoonErrors,
      trace: traceHash(state),
    };
    pre.textContent = JSON.stringify(result);
    document.title = 'SIM DONE';
  } catch (err) {
    pre.textContent = JSON.stringify({ seed, mode: 'sim', error: String((err && err.stack) || err) });
    document.title = 'SIM ERROR';
  }
}

function traceHash(state) {
  let h = 0;
  const mix = (n) => { h = (Math.imul(h, 31) + Math.round(n * 100)) | 0; };
  for (const p of state.players) { mix(p.x); mix(p.y); }
  mix(state.ball.x); mix(state.ball.y);
  return (h >>> 0).toString(16);
}

kickoffMatch(document.getElementById('game'));
