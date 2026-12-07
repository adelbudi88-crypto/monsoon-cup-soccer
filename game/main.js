// Monsoon Cup — boot, loop, and the one action: KICK.
// Space tap passes, Space hold charges a shot, click shoots at the cursor.
// ?shot=kickoff|pass|goal|fulltime stages a screenshot scene (seeded).
// ?sim=1&seed=N runs a full 120-second match as fast as possible and
// reports the result on window.__simResult for the play-test harness.

import { CONFIG, mulberry32, clamp } from './config.js';
import { trackKickInput, kickDirection, consumeSpaceTap, consumeMouseClick, chargePower } from './input.js';
import { startMatch, tickMatchClock, scoreGoal, resetKickoff } from './match.js';
import { pressCarrier, holdShape, chaseLooseBall, aiDecide, switchControlToNearest } from './teams.js';
import { stepBall, nearestTeammateInCone, passToTeammate, shootAtGoal } from './physics.js';
import { recoverStamina, staminaFactor, spendSprint } from './stamina.js';
import { render, crowdCheer } from './render.js';
import { stageShot } from './shots.js';

window.__errors = [];
window.addEventListener('error', (event) => {
  window.__errors.push(String(event.message || event.error || 'unknown error'));
});

export function kickoffMatchGame(canvas) {
  const ctx = canvas.getContext('2d');
  const params = new URLSearchParams(window.location.search);
  const seed = Number(params.get('seed') || '1');
  const state = {
    random: mulberry32(seed),
    crowd: [],
    confetti: [],
    passTarget: null,
    autoPlay: params.get('auto') === '1',
    timeLeft: CONFIG.matchSeconds,
    phase: 'play',
    phaseTimer: 0,
    score: { home: 0, away: 0 },
    stats: null,
    players: [],
    ball: null,
    controlled: null,
    kickoffTeam: 'home',
    goalBanner: 0,
    goalScorer: null,
    power: 0,
    charging: false,
    passLine: null,
    crowdExcite: 0,
    tick: 0,
    errors: [],
  };
  // Crowd: fixed dots from the same seed, so every render agrees.
  const crowdRandom = mulberry32(seed * 7919 + 13);
  const crowdColors = ['#ff6b6b', '#ffd60a', '#4dabff', '#ffffff', '#ff9f43', '#c77dff', '#7bed9f', '#ff7b9c'];
  for (let i = 0; i < 1500; i++) {
    const band = i % 2 === 0 ? { y0: 6, y1: 84 } : { y0: 636, y1: 684 };
    state.crowd.push({
      x: 6 + crowdRandom() * (CONFIG.width - 12),
      y: band.y0 + crowdRandom() * (band.y1 - band.y0),
      color: crowdColors[Math.floor(crowdRandom() * crowdColors.length)],
      phase: crowdRandom() * Math.PI * 2,
    });
  }
  const input = trackKickInput(canvas);
  startMatch(state);

  const shot = params.get('shot');
  if (shot) {
    stageShot(state, shot);
    render(state, ctx, 1200);
    window.__shotReady = true;
    return state;
  }

  let last = performance.now();
  let accumulated = 0;

  function update(dt) {
    state.tick += 1;
    if (state.crowdExcite > 0) state.crowdExcite = Math.max(0, state.crowdExcite - dt * 0.4);
    if (state.passLine) {
      state.passLine.ttl -= dt;
      if (state.passLine.ttl <= 0) state.passLine = null;
    }
    if (state.passTarget) {
      state.passTargetTtl -= dt;
      if (state.passTargetTtl <= 0) state.passTarget = null;
    }
    if (state.confetti) {
      for (const piece of state.confetti) {
        piece.x += piece.vx * dt;
        piece.y += piece.vy * dt;
        piece.ttl -= dt;
      }
    }
    if (state.phase === 'goal') {
      state.goalBanner -= dt;
      state.phaseTimer += dt;
      if (state.phaseTimer >= CONFIG.goalBannerSeconds) resetKickoff(state);
      return;
    }
    if (state.phase === 'kickoff') {
      state.phaseTimer += dt;
      if (state.phaseTimer >= CONFIG.kickoffPauseSeconds) state.phase = 'play';
      return;
    }
    if (state.phase === 'fulltime') {
      if (consumeSpaceTap(input) || input.space) {
        startMatch(state);
      }
      return;
    }
    // Play phase.
    tickMatchClock(state, dt);
    if (state.phase !== 'play') return;

    const controlled = state.controlled;
    const carrier = state.ball.owner;
    // Possession clock.
    if (carrier) state.stats.possession[carrier.team] += dt;

    // Human control (or auto-play): move the controlled player.
    if (controlled) {
      const dir = kickDirection(input);
      const sprinting = input.sprint && dir;
      let speed = CONFIG.walkSpeed * staminaFactor(controlled);
      if (sprinting) {
        if (spendSprint(controlled, dt)) speed = CONFIG.sprintSpeed * staminaFactor(controlled);
      } else {
        recoverStamina(controlled, dt);
      }
      if (dir) {
        controlled.x += dir.x * speed * dt;
        controlled.y += dir.y * speed * dt;
        controlled.face = Math.atan2(dir.y, dir.x);
        controlled.x = clamp(controlled.x, CONFIG.pitch.x + 13, CONFIG.pitch.x + CONFIG.pitch.w - 13);
        controlled.y = clamp(controlled.y, CONFIG.pitch.y + 13, CONFIG.pitch.y + CONFIG.pitch.h - 13);
      }
      // KICK: the one action.
      if (carrier === controlled) {
        if (consumeMouseClick(input)) {
          shootAtGoal(state, controlled, input.mouse.clickX, input.mouse.clickY, 0.85);
        } else if (input.space) {
          state.charging = true;
          state.power = chargePower(input);
          // A quick tap (under 0.22s) is a pass, decided on release.
          if (state.power > 0.02) state.charging = true;
        } else if (state.charging) {
          const held = state.power;
          state.charging = false;
          state.power = 0;
          if (held < 0.25) {
            // Tap: pass to the nearest teammate in the facing direction.
            const faceDir = { x: Math.cos(controlled.face), y: Math.sin(controlled.face) };
            const mate = nearestTeammateInCone(state, controlled, faceDir);
            if (mate) {
              passToTeammate(state, controlled, mate);
              state.passTarget = mate;
              state.controlled = mate;
            }
          } else {
            // Hold and release: shoot at the goal.
            shootAtGoal(state, controlled, undefined, undefined, held);
          }
        }
      } else if (consumeSpaceTap(input)) {
        // Not on the ball: Space switches control to the nearest teammate.
        switchControlToNearest(state);
      }
    }

    pressCarrier(state, dt);
    holdShape(state, dt);
    chaseLooseBall(state, dt);
    aiDecide(state, dt);

    // Loose ball: first player to touch it takes it. A fast ball
    // (a shot above 420 px/s) cannot be trapped — it beats the catch.
    if (!state.ball.owner) {
      for (const player of state.players) {
        const dx = player.x - state.ball.x;
        const dy = player.y - state.ball.y;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (player.cool <= 0 && d < CONFIG.playerRadius + CONFIG.ballRadius - 2 && Math.abs(state.ball.vx) + Math.abs(state.ball.vy) < 420) {
          if (state.passTarget === player) state.stats.passDone[player.team] += 1;
          state.ball.owner = player;
          state.ball.ownerTeam = player.team;
          state.ball.vx = 0;
          state.ball.vy = 0;
          state.ball.z = 0;
          state.passTarget = null;
          if (player.team === 'home' && !state.autoPlay) state.controlled = player;
          break;
        }
      }
    }

    const scorer = stepBall(state, dt);
    if (scorer) {
      scoreGoal(state, scorer);
      crowdCheer(state);
    }
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    accumulated += dt;
    while (accumulated >= 1 / 60) {
      update(1 / 60);
      accumulated -= 1 / 60;
    }
    render(state, ctx, now);
    requestAnimationFrame(frame);
  }

  // Headless play-test: run the whole match as fast as possible.
  if (params.get('sim') === '1') {
    state.autoPlay = true;
    const steps = CONFIG.matchSeconds * 60 + 2400;
    const trace = [];
    try {
      for (let i = 0; i < steps; i++) {
        update(1 / 60);
        if (i % 600 === 0) {
          trace.push({
            tick: i,
            phase: state.phase,
            bx: Math.round(state.ball.x),
            by: Math.round(state.ball.y),
            bz: Math.round(state.ball.z),
            bvx: Math.round(state.ball.vx),
            bvy: Math.round(state.ball.vy),
            owner: state.ball.owner ? state.ball.owner.team + state.ball.owner.num : null,
            tl: Math.round(state.timeLeft),
          });
        }
        if (state.phase === 'fulltime') break;
      }
      render(state, ctx, 1200);
      window.__simResult = {
        ok: true,
        phase: state.phase,
        score: state.score,
        stats: state.stats,
        ticks: state.tick,
        timeLeft: state.timeLeft,
        errors: window.__errors,
        trace,
      };
      document.title = 'SIM:' + JSON.stringify(window.__simResult);
    } catch (err) {
      window.__simResult = { ok: false, error: String(err && err.message || err) };
      document.title = 'SIM:' + JSON.stringify(window.__simResult);
    }
    window.__shotReady = true;
    return state;
  }

  requestAnimationFrame(frame);
  return state;
}

const canvas = document.getElementById('game');
window.__gameState = kickoffMatchGame(canvas);
