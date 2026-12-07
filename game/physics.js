// Monsoon Cup — physics: kicks, passes, shots, ball flight, saves, pickups.
// A pass travels with a small hop; a shot rises on an arc and drops at the
// goal. The keeper saves some shots, not all. The ball never deadlocks:
// chasers run right up to it and the pickup radius always takes it.

import { PITCH, GOAL, BALL_R, PICKUP_R, PASS, SHOT, SAVE, clamp, dist } from './config.js';
import { recordGoal } from './match.js';

const G = 1400; // px/s^2, ball gravity for arcs

export function kickBall(state, from, tx, ty, speed, peak) {
  const dx = tx - from.x, dy = ty - from.y;
  const d = Math.hypot(dx, dy) || 1;
  const b = state.ball;
  b.vx = (dx / d) * speed;
  b.vy = (dy / d) * speed;
  b.vz = peak > 0 ? Math.sqrt(2 * G * peak) : 0;
  b.x = from.x; b.y = from.y; b.z = 0;
  b.lastTouch = from.team;
  b.trail = [{ x: b.x, y: b.y, z: 0 }];
}

export function passToTeammate(state, from, to) {
  state.stats.passes[from.team].tried++;
  kickBall(state, from, to.x, to.y, PASS.speed, 10);
  state.ball.isShot = false;
  state.carrier = null;
  state.passTarget = { player: to, team: from.team, until: state.time + PASS.window, fromX: from.x, fromY: from.y };
  state.passLabelUntil = state.time + 0.9;
}

export function shootAtGoal(state, from, tx, ty, power) {
  const p = Math.max(SHOT.minPower, Math.min(1, power));
  state.stats.shots[from.team]++;
  kickBall(state, from, tx, ty, SHOT.maxSpeed * (0.55 + 0.45 * p), 18 + 52 * p);
  state.ball.isShot = true;
  state.carrier = null;
  state.passTarget = null;
}

export function ballArc(ball, dt) {
  if (ball.z > 0 || ball.vz !== 0) {
    ball.vz -= G * dt;
    ball.z += ball.vz * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = ball.vz < -90 ? -ball.vz * 0.35 : 0;
    }
  }
}

export function predictPoint(ball, player, lead) {
  return {
    x: clamp(ball.x + ball.vx * lead, PITCH.x + 10, PITCH.x + PITCH.w - 10),
    y: clamp(ball.y + ball.vy * lead, PITCH.y + 10, PITCH.y + PITCH.h - 10),
  };
}

export function stepBall(state, dt) {
  const b = state.ball;
  const carrier = state.carrier;

  if (carrier) {
    // Dribble: the ball rides just ahead of the carrier.
    b.x = carrier.x + carrier.faceX * 18;
    b.y = carrier.y + carrier.faceY * 18;
    b.z = 0; b.vx = 0; b.vy = 0; b.vz = 0;
    b.trail = [];
    return;
  }
  if (state.phase !== 'play') return;

  b.x += b.vx * dt;
  b.y += b.vy * dt;
  ballArc(b, dt);
  const speed = Math.hypot(b.vx, b.vy);
  if (b.z === 0) {
    const f = Math.max(0, 1 - 1.7 * dt);
    b.vx *= f; b.vy *= f;
  } else {
    const f = Math.max(0, 1 - 0.25 * dt);
    b.vx *= f; b.vy *= f;
  }

  // Trail for the motion streak, only while the ball is moving.
  if (speed > 120) {
    b.trail.unshift({ x: b.x, y: b.y, z: b.z });
    if (b.trail.length > 18) b.trail.pop();
  } else if (b.trail.length > 0) {
    b.trail.pop();
  }

  const cy = PITCH.y + PITCH.h / 2;
  const inMouth = b.y > cy - GOAL.mouth / 2 && b.y < cy + GOAL.mouth / 2;

  // Keeper save: a shot crossing near the line, keeper inside the save radius.
  if (b.isShot) {
    const defendingLeft = b.vx < 0;
    const lineX = defendingLeft ? PITCH.x : PITCH.x + PITCH.w;
    const nearLine = defendingLeft ? b.x < lineX + 64 : b.x > lineX - 64;
    if (nearLine && inMouth) {
      const keeper = state.players.find(
        (p) => p.role === 'GK' && p.team === (defendingLeft ? 'monsoon' : 'paddy'));
      if (keeper && dist(keeper.x, keeper.y, b.x, b.y) < SAVE.radius) {
        state.stats.saves[keeper.team]++;
        b.vx = -b.vx * 0.45 + (defendingLeft ? 60 : -60);
        b.vy = (state.rng() - 0.5) * 320;
        b.vz = 130;
        b.isShot = false;
        b.x = lineX + (defendingLeft ? 12 : -12);
        return;
      }
    }
  }

  // Goal: across the line, inside the mouth. Top-down: the line is the line,
  // the shot's rise is visual polish (scale + shadow), not a bar to clear.
  if (b.x < PITCH.x - 2 && inMouth) {
    recordGoal(state, 'paddy');
    return;
  }
  if (b.x > PITCH.x + PITCH.w + 2 && inMouth) {
    recordGoal(state, 'monsoon');
    return;
  }

  // Walls: bounce, except the mouth corridor lets the ball through to a goal.
  if (b.y < PITCH.y + BALL_R) { b.y = PITCH.y + BALL_R; b.vy = Math.abs(b.vy) * 0.55; }
  if (b.y > PITCH.y + PITCH.h - BALL_R) { b.y = PITCH.y + PITCH.h - BALL_R; b.vy = -Math.abs(b.vy) * 0.55; }
  if (b.x < PITCH.x + BALL_R && !inMouth) { b.x = PITCH.x + BALL_R; b.vx = Math.abs(b.vx) * 0.55; }
  if (b.x > PITCH.x + PITCH.w - BALL_R && !inMouth) { b.x = PITCH.x + PITCH.w - BALL_R; b.vx = -Math.abs(b.vx) * 0.55; }
  // Behind the goal line but outside the mouth (over the bar / wide): bounce back in.
  if (b.x < PITCH.x - 2 && !inMouth) { b.x = PITCH.x + BALL_R; b.vx = Math.abs(b.vx) * 0.5; }
  if (b.x > PITCH.x + PITCH.w + 2 && !inMouth) { b.x = PITCH.x + PITCH.w - BALL_R; b.vx = -Math.abs(b.vx) * 0.5; }

  // Interception: a defender in the passing lane takes a travelling pass.
  // Only once the ball has slowed off its first burst, so a presser standing
  // on the passer cannot steal the kick itself.
  if (state.passTarget && b.z < 14 && Math.hypot(b.vx, b.vy) < 480) {
    for (const p of state.players) {
      if (p.team === state.passTarget.team) continue;
      if (dist(p.x, p.y, b.x, b.y) < 16) {
        state.passTarget = null;
        state.carrier = p;
        state.ball.lastTouch = p.team;
        p.thinkAt = state.time + 0.6;
        b.isShot = false;
        b.trail = [];
        break;
      }
    }
  }

  // Pickup: a slow, low ball is taken by the nearest player in range.
  if (b.z < 14 && Math.hypot(b.vx, b.vy) < 300) {
    let best = null, bestD = Infinity;
    for (const p of state.players) {
      const d = dist(p.x, p.y, b.x, b.y);
      if (d < PICKUP_R && d < bestD) { bestD = d; best = p; }
    }
    if (best) {
      if (state.passTarget) {
        if (state.passTarget.player === best) state.stats.passes[state.passTarget.team].ok++;
        state.passTarget = null;
      }
      state.carrier = best;
      state.ball.lastTouch = best.team;
      // A new carrier holds the ball briefly before its first decision,
      // so play is dribbling and passing, not instant hot potato.
      best.thinkAt = state.time + 0.6;
      b.isShot = false;
      b.trail = [];
    }
  }

  // Pass window: the receiver keeps chasing the predicted point for 1.5 s.
  if (state.passTarget && state.time > state.passTarget.until) {
    state.passTarget = null;
  }
}
