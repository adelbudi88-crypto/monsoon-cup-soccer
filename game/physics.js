// Monsoon Cup — the ball: kick it, pass it, shoot it, watch it arc.
// A shot rises (z) and its shadow shrinks; a pass travels flat and true.

import { CONFIG, clamp, distance } from './config.js';

export function kickBall(ball, dx, dy, power) {
  const length = Math.sqrt(dx * dx + dy * dy) || 1;
  const speed = CONFIG.shotSpeed * (0.35 + 0.65 * power);
  ball.vx = (dx / length) * speed;
  ball.vy = (dy / length) * speed;
  ball.vz = 150 * power;
  ball.z = Math.max(ball.z, 2);
  ball.owner = null;
  ball.ownerTeam = null;
  ball.trail = [];
}

export function passToTeammate(state, from, to) {
  const ball = state.ball;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.sqrt(dx * dx + dy * dy) || 1;
  // Lead the receiver slightly so the pass arrives at their feet.
  const lead = 0.22;
  const tx = to.x + to.vx * lead;
  const ty = to.y + to.vy * lead;
  const tdx = tx - ball.x;
  const tdy = ty - ball.y;
  const tdist = Math.sqrt(tdx * tdx + tdy * tdy) || 1;
  ball.vx = (tdx / tdist) * CONFIG.passSpeed;
  ball.vy = (tdy / tdist) * CONFIG.passSpeed;
  ball.vz = 0;
  ball.z = 0;
  ball.owner = null;
  ball.ownerTeam = null;
  ball.trail = [];
  state.passLine = { from: { x: from.x, y: from.y }, to: { x: tx, y: ty }, ttl: 0.6 };
  // The receiver keeps chasing the ball for 1.5 s — longer than the
  // 0.6 s pass line stays drawn, so a long pass still finds its man.
  state.passTargetTtl = 1.5;
  state.stats.passes[from.team] += 1;
  return { x: tx, y: ty, dist };
}

export function shootAtGoal(state, shooter, tx, ty, power) {
  const goal = goalTarget(state, shooter.team);
  const aimX = tx !== undefined ? tx : goal.x;
  const aimY = ty !== undefined ? ty : goal.y;
  const dx = aimX - state.ball.x;
  const dy = aimY - state.ball.y;
  kickBall(state.ball, dx, dy, power);
  state.stats.shots[shooter.team] += 1;
  state.ball.lastTouch = shooter.team;
}

export function goalTarget(state, team) {
  const pitch = CONFIG.pitch;
  const cy = pitch.y + pitch.h / 2;
  // Home attacks right, away attacks left.
  if (team === 'home') return { x: pitch.x + pitch.w + 6, y: cy };
  return { x: pitch.x - 6, y: cy };
}

export function ballArc(ball, dt) {
  if (ball.z > 0 || ball.vz !== 0) {
    ball.vz -= 520 * dt;
    ball.z += ball.vz * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = 0;
    }
  }
}

function goalMouthHit(state) {
  const pitch = CONFIG.pitch;
  const cy = pitch.y + pitch.h / 2;
  const half = CONFIG.goalMouth / 2;
  const ball = state.ball;
  if (ball.z > 26) return null;
  if (ball.x - CONFIG.ballRadius <= pitch.x && Math.abs(ball.y - cy) < half) {
    return 'away'; // ball crossed the left line: away scores
  }
  if (ball.x + CONFIG.ballRadius >= pitch.x + pitch.w && Math.abs(ball.y - cy) < half) {
    return 'home'; // ball crossed the right line: home scores
  }
  return null;
}

export function stepBall(state, dt) {
  const ball = state.ball;
  const pitch = CONFIG.pitch;
  const cy = pitch.y + pitch.h / 2;
  const half = CONFIG.goalMouth / 2;

  if (ball.owner) {
    // Glued to the carrier's feet, slightly ahead of their facing.
    const carrier = ball.owner;
    ball.x = carrier.x + Math.cos(carrier.face) * 15;
    ball.y = carrier.y + Math.sin(carrier.face) * 15;
    ball.vx = 0;
    ball.vy = 0;
    ball.z = 0;
    ball.trail = [];
    return null;
  }

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const damp = Math.exp(-CONFIG.ballDamping * dt);
  ball.vx *= damp;
  ball.vy *= damp;
  ballArc(ball, dt);

  ball.trail.push({ x: ball.x, y: ball.y, z: ball.z });
  if (ball.trail.length > 14) ball.trail.shift();

  // Goal?
  const scorer = goalMouthHit(state);
  if (scorer) return scorer;

  // Walls: bounce off the pitch edges, except inside the goal mouths
  // where the net catches the ball behind the line.
  const r = CONFIG.ballRadius;
  const inMouth = Math.abs(ball.y - cy) < half;
  if (ball.y - r < pitch.y) {
    ball.y = pitch.y + r;
    ball.vy = Math.abs(ball.vy) * 0.55;
  }
  if (ball.y + r > pitch.y + pitch.h) {
    ball.y = pitch.y + pitch.h - r;
    ball.vy = -Math.abs(ball.vy) * 0.55;
  }
  if (!inMouth) {
    if (ball.x - r < pitch.x) {
      ball.x = pitch.x + r;
      ball.vx = Math.abs(ball.vx) * 0.55;
    }
    if (ball.x + r > pitch.x + pitch.w) {
      ball.x = pitch.x + pitch.w - r;
      ball.vx = -Math.abs(ball.vx) * 0.55;
    }
  } else {
    // Behind the line inside the mouth: the net stops the ball.
    if (ball.x < pitch.x - CONFIG.goalDepth) {
      ball.x = pitch.x - CONFIG.goalDepth;
      ball.vx = 0;
    }
    if (ball.x > pitch.x + pitch.w + CONFIG.goalDepth) {
      ball.x = pitch.x + pitch.w + CONFIG.goalDepth;
      ball.vx = 0;
    }
  }

  // Goalposts: the two mouth corners bounce the ball.
  for (const postY of [cy - half, cy + half]) {
    for (const postX of [pitch.x, pitch.x + pitch.w]) {
      const d = distance(ball.x, ball.y, postX, postY);
      if (d < r + 4 && d > 0.01) {
        const nx = (ball.x - postX) / d;
        const ny = (ball.y - postY) / d;
        const dot = ball.vx * nx + ball.vy * ny;
        if (dot < 0) {
          ball.vx -= 2 * dot * nx;
          ball.vy -= 2 * dot * ny;
          ball.vx *= 0.7;
          ball.vy *= 0.7;
        }
      }
    }
  }
  return null;
}

export function nearestTeammateInCone(state, from, dir) {
  let best = null;
  let bestScore = Infinity;
  for (const player of state.players) {
    if (player.team !== from.team || player === from) continue;
    const dx = player.x - from.x;
    const dy = player.y - from.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < 30) continue;
    const dot = (dx * dir.x + dy * dir.y) / (dist || 1);
    if (dot < 0.2) continue;
    const score = dist - dot * 120;
    if (score < bestScore) {
      bestScore = score;
      best = player;
    }
  }
  return best;
}
