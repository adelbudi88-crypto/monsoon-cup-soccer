// Monsoon Cup — the other nine players: pressing, shape, goalkeeping.
// Two nearest defenders press the carrier; everyone else holds shape.

import { CONFIG, clamp, distance } from './config.js';
import { goalTarget, nearestTeammateInCone, passToTeammate, shootAtGoal } from './physics.js';
import { staminaFactor } from './stamina.js';

export function pressCarrier(state, dt) {
  const ball = state.ball;
  if (state.phase === 'play') keeperPlay(state, dt);
  if (!ball.owner || state.phase !== 'play') return;
  const carrier = ball.owner;
  const defending = state.players.filter((p) => p.team !== carrier.team && p.role !== 'gk');
  defending.sort((a, b) => distance(a.x, a.y, ball.x, ball.y) - distance(b.x, b.y, ball.x, ball.y));
  const pressers = defending.slice(0, 2);
  for (const defender of pressers) {
    const d = distance(defender.x, defender.y, ball.x, ball.y);
    const speed = CONFIG.walkSpeed * 0.92 * staminaFactor(defender);
    if (d > CONFIG.pressRadius * 0.5) {
      moveToward(defender, ball.x, ball.y, speed, dt);
    } else {
      moveToward(defender, ball.x, ball.y, speed * 0.55, dt);
    }
    // Steal: hold close to the carrier and the ball changes feet.
    if (d < CONFIG.stealRadius) {
      defender.pressHold += dt;
      if (defender.pressHold > CONFIG.stealHoldSeconds && defender.cool <= 0) {
        defender.pressHold = 0;
        defender.cool = 1.2;
        carrier.cool = 0.6;
        ball.owner = defender;
        ball.ownerTeam = defender.team;
        state.stats.tackles[defender.team] += 1;
        state.passLine = null;
        if (defender.team === 'home') state.controlled = defender;
      }
    } else {
      defender.pressHold = Math.max(0, defender.pressHold - dt * 2);
    }
  }
}

function keeperPlay(state, dt) {
  const ball = state.ball;
  // Goalkeeper tracks the ball along the mouth — even while a shot is
  // in flight, so a keeper can parry instead of watching it go in.
  for (const keeper of state.players.filter((p) => p.role === 'gk')) {
    const pitch = CONFIG.pitch;
    const guardX = keeper.team === 'home'
      ? pitch.x + 22
      : pitch.x + pitch.w - 22;
    const targetY = clamp(ball.y, pitch.y + pitch.h / 2 - 52, pitch.y + pitch.h / 2 + 52);
    const d = distance(keeper.x, keeper.y, guardX, targetY);
    // A keeper reacts slowly to a fast ball: it cannot shadow a shot.
    const ballSpeed = Math.abs(ball.vx) + Math.abs(ball.vy);
    const react = ballSpeed > 300 ? 0.45 : 0.8;
    if (d > 4) moveToward(keeper, guardX, targetY, CONFIG.walkSpeed * react, dt);
    // A keeper smothers a slow ball that reaches the box, and parries
    // a fast shot on target away from the goal instead of catching it.
    if (!ball.owner) {
      const d = distance(keeper.x, keeper.y, ball.x, ball.y);
      const speed = Math.abs(ball.vx) + Math.abs(ball.vy);
      const towardGoal = keeper.team === 'home' ? ball.vx < 0 : ball.vx > 0;
      if (d < 15 && towardGoal && speed >= 260) {
        ball.vx = (keeper.team === 'home' ? 1 : -1) * (180 + state.random() * 160);
        ball.vy = (state.random() - 0.5) * 320;
        ball.vz = 60;
        keeper.cool = 0.8;
        state.stats.saves[keeper.team] += 1;
      } else if (d < 20 && speed < 260) {
        ball.owner = keeper;
        ball.ownerTeam = keeper.team;
        ball.vx = 0;
        ball.vy = 0;
        state.stats.saves[keeper.team] += 1;
        if (keeper.team === 'home') state.controlled = keeper;
      }
    }
  }
}

export function holdShape(state, dt) {
  const ball = state.ball;
  const carrier = ball.owner;
  for (const player of state.players) {
    if (player.cool > 0) player.cool -= dt;
    if (carrier && player === carrier) continue;
    if (carrier && player.team !== carrier.team && player.role !== 'gk') continue; // pressers handled elsewhere
    // The pass receiver runs to meet the ball, chasing where it will
    // be, not where it is — a pure pursuit always arrives late.
    if (state.passTarget === player && !carrier) {
      const lead = 0.25;
      moveToward(player, ball.x + ball.vx * lead, ball.y + ball.vy * lead, CONFIG.walkSpeed * 0.95 * staminaFactor(player), dt);
      continue;
    }
    // Drift toward home spot, shaded toward the ball.
    const shade = 0.22;
    const tx = player.hx + (ball.x - player.hx) * shade;
    const ty = player.hy + (ball.y - player.hy) * shade;
    const d = distance(player.x, player.y, tx, ty);
    if (d > 8) {
      moveToward(player, tx, ty, CONFIG.walkSpeed * 0.55 * staminaFactor(player), dt);
    }
  }
}

export function chaseLooseBall(state, dt) {
  const ball = state.ball;
  if (ball.owner || state.phase !== 'play') return;
  // A loose ball is everyone's ball: the nearest two field players of
  // each team chase it, so it never rolls around untouched.
  for (const team of ['home', 'away']) {
    const chasers = state.players
      .filter((p) => p.team === team && p.role !== 'gk')
      .sort((a, b) => distance(a.x, a.y, ball.x, ball.y) - distance(b.x, b.y, ball.x, ball.y))
      .slice(0, 2);
    for (const chaser of chasers) {
      const d = distance(chaser.x, chaser.y, ball.x, ball.y);
      // Run right onto the ball: the pickup radius is 19 px, so stopping
      // at 24 px would strand a resting ball forever.
      if (d > 8) {
        moveToward(chaser, ball.x, ball.y, CONFIG.walkSpeed * 0.98 * staminaFactor(chaser), dt);
      }
    }
  }
}

export function moveToward(player, tx, ty, speed, dt) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const d = Math.sqrt(dx * dx + dy * dy);
  if (d < 0.5) return;
  player.vx = (dx / d) * speed;
  player.vy = (dy / d) * speed;
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  player.face = Math.atan2(dy, dx);
  clampToPitch(player);
}

export function clampToPitch(player) {
  const pitch = CONFIG.pitch;
  const r = CONFIG.playerRadius;
  player.x = clamp(player.x, pitch.x + r, pitch.x + pitch.w - r);
  player.y = clamp(player.y, pitch.y + r, pitch.y + pitch.h - r);
}

export function aiDecide(state, dt) {
  const ball = state.ball;
  if (!ball.owner || state.phase !== 'play') return;
  const carrier = ball.owner;
  if (carrier.team === 'home' && carrier === state.controlled && !state.autoPlay) return;
  // AI with the ball: shoot when close, pass when pressed, dribble otherwise.
  const goal = goalTarget(state, carrier.team);
  const goalDist = distance(carrier.x, carrier.y, goal.x, goal.y);
  const nearestFoe = state.players
    .filter((p) => p.team !== carrier.team)
    .reduce((best, p) => Math.min(best, distance(p.x, p.y, carrier.x, carrier.y)), Infinity);
  const roll = state.random();
  if (goalDist < 300 && roll < dt * 0.9) {
    const aimY = goal.y + (state.random() - 0.5) * 110;
    shootAtGoal(state, carrier, goal.x, aimY, 0.5 + state.random() * 0.35);
    return;
  }
  if (nearestFoe < 70 && roll < dt * 3.0) {
    const dir = { x: Math.cos(carrier.face), y: Math.sin(carrier.face) };
    const mate = nearestTeammateInCone(state, carrier, dir);
    if (mate) {
      passToTeammate(state, carrier, mate);
      state.passTarget = mate;
      if (mate.team === 'home') state.controlled = mate;
      return;
    }
  }
  if (goalDist > 240) {
    // Dribble upfield toward the goal.
    moveToward(carrier, goal.x, carrier.y + (state.random() - 0.5) * 30, CONFIG.walkSpeed * 0.8 * staminaFactor(carrier), dt);
  }
}

export function switchControlToNearest(state) {
  const ball = state.ball;
  let best = null;
  let bestD = Infinity;
  for (const player of state.players) {
    if (player.team !== 'home') continue;
    const d = ball.owner ? distance(player.x, player.y, ball.owner.x, ball.owner.y) : distance(player.x, player.y, ball.x, ball.y);
    if (d < bestD) {
      bestD = d;
      best = player;
    }
  }
  if (best) state.controlled = best;
}
