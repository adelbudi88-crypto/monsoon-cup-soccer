// Monsoon Cup — teams: pressing, shape, keeper, carrier brain.
// Two nearest opponents press the carrier; the rest hold shape; the keeper
// tracks the ball and dives at shots. The AI carrier passes, shoots and
// dribbles so a full match plays itself end to end.

import { PITCH, GOAL, SPEEDS, STAMINA, PRESS, TACKLE, PASS, SHOT, SAVE, TEAM_HOME, TEAM_AWAY, clamp, dist } from './config.js';
import { drainStamina, recoverStamina, tiredFactor } from './stamina.js';
import { passToTeammate, shootAtGoal, predictPoint } from './physics.js';

export function pressCarrier(state, dt) {
  const carrier = state.carrier;
  if (!carrier || state.phase !== 'play') return;
  const foes = state.players
    .filter((p) => p.team !== carrier.team && p.role !== 'GK')
    .sort((a, b) => dist(a.x, a.y, carrier.x, carrier.y) - dist(b.x, b.y, carrier.x, carrier.y));
  for (let i = 0; i < Math.min(PRESS.count, foes.length); i++) {
    chasePoint(foes[i], carrier.x, carrier.y, SPEEDS.chase, dt, state);
  }
}

export function holdShape(state, dt) {
  const carrier = state.carrier;
  for (const p of state.players) {
    if (p.role === 'GK') continue;
    // The designated receiver runs at the ball's predicted point, even
    // though the carrier is gone mid-pass: this is what makes passes land.
    if (state.passTarget && state.passTarget.player === p) {
      const pt = predictPoint(state.ball, p, PASS.lead);
      chasePoint(p, pt.x, pt.y, SPEEDS.chase, dt, state);
      continue;
    }
    if (carrier && p === carrier) continue;
    // Pressers are moved by pressCarrier; the rest drift to support spots.
    if (carrier && p.team !== carrier.team) {
      const foes = state.players
        .filter((q) => q.team !== carrier.team && q.role !== 'GK')
        .sort((a, b) => dist(a.x, a.y, carrier.x, carrier.y) - dist(b.x, b.y, carrier.x, carrier.y));
      if (foes.indexOf(p) < PRESS.count) continue;
    }
    let tx = p.homeX, ty = p.homeY;
    if (carrier && p.team === carrier.team) {
      // Teammates spread upfield of the carrier, one of them the pass option.
      const dir = carrier.team === 'monsoon' ? 1 : -1;
      tx = clamp(carrier.x + dir * (120 + 90 * ((p.num % 3))), PITCH.x + 60, PITCH.x + PITCH.w - 60);
      ty = clamp(p.homeY + (carrier.y - (PITCH.y + PITCH.h / 2)) * 0.35, PITCH.y + 50, PITCH.y + PITCH.h - 50);
    }
    driftTo(p, tx, ty, SPEEDS.walk * 0.55, dt, state);
  }
}

export function moveKeeper(state, dt) {
  for (const p of state.players) {
    if (p.role !== 'GK') continue;
    const b = state.ball;
    const defendingLeft = p.team === 'monsoon'; // Monsoon defends the left goal
    const gx = defendingLeft ? PITCH.x + 26 : PITCH.x + PITCH.w - 26;
    const goalY = PITCH.y + PITCH.h / 2;
    let tx = gx, ty = goalY + (b.y - goalY) * 0.22;
    const towardGoal = defendingLeft ? b.vx < -80 : b.vx > 80;
    const fast = Math.hypot(b.vx, b.vy) > SAVE.fastSpeed;
    if (state.ball.isShot && towardGoal) {
      // Dive at the predicted crossing point; fast shots give less reaction.
      const t = Math.abs((gx - b.x) / (b.vx || 1));
      const crossY = b.y + b.vy * t;
      const react = fast ? SAVE.fastReact : 1;
      tx = gx + (defendingLeft ? 8 : -8);
      ty = clamp(crossY, goalY - GOAL.mouth / 2 + 8, goalY + GOAL.mouth / 2 - 8);
      moveTo(p, tx, ty, SPEEDS.keeper * react, dt, state);
    } else {
      moveTo(p, tx, clamp(ty, goalY - 90, goalY + 90), SPEEDS.walk * 0.8, dt, state);
    }
  }
}

export function chooseReceiver(state, carrier) {
  const dir = carrier.team === 'monsoon' ? 1 : -1;
  const mates = state.players.filter((p) => p.team === carrier.team && p !== carrier && p.role !== 'GK');
  let best = null, bestScore = -Infinity;
  for (const m of mates) {
    const ahead = (m.x - carrier.x) * dir;
    const d = dist(carrier.x, carrier.y, m.x, m.y);
    if (d < 40) continue;
    // Prefer a mate ahead of the ball, open (no foe within 45), and in range.
    let open = 0;
    for (const f of state.players) {
      if (f.team !== carrier.team && dist(f.x, f.y, m.x, m.y) < 45) open -= 1;
    }
    const score = ahead * 0.9 - d * 0.25 + open * 30 + state.rng() * 8;
    if (score > bestScore) { bestScore = score; best = m; }
  }
  return best;
}

export function nearestChaser(state, teamKey) {
  let best = null, bestD = Infinity;
  for (const p of state.players) {
    if (p.team !== teamKey || p.role === 'GK') continue;
    const d = dist(p.x, p.y, state.ball.x, state.ball.y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

export function updateTeams(state, dt, cmd, humanTeam) {
  // Human carrier first (if any), then the AI carrier, then everyone else.
  const carrier = state.carrier;
  if (carrier && humanTeam && carrier.team === humanTeam && cmd) {
    controlCarrier(state, carrier, cmd, dt);
  } else if (carrier) {
    aiCarrierThink(state, carrier, dt);
  }
  pressCarrier(state, dt);
  holdShape(state, dt);
  moveKeeper(state, dt);
  chaseLooseBall(state, dt);
  tackleCarrier(state, dt);
}

export function controlCarrier(state, carrier, cmd, dt) {
  const speed = SPEEDS.dribble * (cmd.sprint ? 1.25 : 1) * tiredFactor(carrier);
  carrier.sprinting = cmd.sprint && cmd.moving;
  if (cmd.sprint) drainStamina(carrier, dt, true);
  else recoverStamina(carrier, dt, cmd.moving);
  movePlayer(carrier, cmd.mx * speed, cmd.my * speed, dt, state);
  if (cmd.moving) { carrier.faceX = cmd.mx; carrier.faceY = cmd.my; }
  if (cmd.passTap) {
    const to = chooseReceiver(state, carrier);
    if (to) passToTeammate(state, carrier, to);
  }
  if (cmd.shoot) {
    const s = cmd.shoot;
    const goalX = carrier.team === 'monsoon' ? PITCH.x + PITCH.w + 10 : PITCH.x - 10;
    const goalY = PITCH.y + PITCH.h / 2 + (carrier.y - (PITCH.y + PITCH.h / 2)) * 0.2;
    shootAtGoal(state, carrier, s.x ?? goalX, s.y ?? goalY, s.power);
  }
}

export function aiCarrierThink(state, carrier, dt) {
  if (state.phase !== 'play') return;
  if (state.time < carrier.thinkAt) return;
  carrier.thinkAt = state.time + 0.45 + state.rng() * 0.25;
  const goalX = carrier.team === 'monsoon' ? PITCH.x + PITCH.w : PITCH.x;
  const goalY = PITCH.y + PITCH.h / 2;
  const dGoal = dist(carrier.x, carrier.y, goalX, goalY);
  const nearestFoe = Math.min(...state.players
    .filter((p) => p.team !== carrier.team)
    .map((p) => dist(p.x, p.y, carrier.x, carrier.y)));
  if (dGoal < 380 && Math.abs(carrier.y - goalY) < 220) {
    // In range: shoot. Power grows as the shot gets closer.
    const power = clamp(0.55 + (380 - dGoal) / 500, 0.55, 1);
    const aimY = goalY + (state.rng() - 0.5) * GOAL.mouth * 0.9;
    shootAtGoal(state, carrier, goalX, aimY, power);
    return;
  }
  if (nearestFoe < 46) {
    // Pressed: pass to the best open mate.
    const to = chooseReceiver(state, carrier);
    if (to) { passToTeammate(state, carrier, to); return; }
  }
  // Dribble upfield, steering around the nearest foe.
  const dir = carrier.team === 'monsoon' ? 1 : -1;
  const foe = state.players
    .filter((p) => p.team !== carrier.team)
    .sort((a, b) => dist(a.x, a.y, carrier.x, carrier.y) - dist(b.x, b.y, carrier.x, carrier.y))[0];
  let my = (goalY - carrier.y) * 0.002;
  if (foe && dist(foe.x, foe.y, carrier.x, carrier.y) < 90) {
    my += (carrier.y < foe.y ? -1 : 1) * 0.7;
  }
  const speed = SPEEDS.dribble * tiredFactor(carrier);
  movePlayer(carrier, dir * speed, clamp(my, -1, 1) * speed, dt, state);
  carrier.faceX = dir; carrier.faceY = clamp(my, -1, 1);
  recoverStamina(carrier, dt, true);
}

function chaseLooseBall(state, dt) {
  if (state.carrier || state.phase !== 'play') return;
  const b = state.ball;
  if (Math.hypot(b.vx, b.vy) > 240) return; // ball still travelling; wait for it
  for (const teamKey of ['monsoon', 'paddy']) {
    const chaser = nearestChaser(state, teamKey);
    if (chaser) chasePoint(chaser, b.x, b.y, SPEEDS.chase, dt, state);
  }
}

function tackleCarrier(state, dt) {
  const carrier = state.carrier;
  if (!carrier || state.phase !== 'play') return;
  for (const f of state.players) {
    if (f.team === carrier.team || f.tackleCooldown > 0) continue;
    f.tackleCooldown = Math.max(0, f.tackleCooldown - dt);
    if (dist(f.x, f.y, carrier.x, carrier.y) < TACKLE.dist) {
      f.tackleHold += dt;
      if (f.tackleHold >= TACKLE.hold) {
        // Steal: the tackler takes the ball and the tackle is counted.
        state.stats.tackles[f.team]++;
        state.carrier = f;
        state.ball.lastTouch = f.team;
        f.tackleHold = 0;
        f.tackleCooldown = TACKLE.cooldown;
        f.thinkAt = state.time + 0.6;
        carrier.tackleCooldown = TACKLE.cooldown;
      }
    } else {
      f.tackleHold = 0;
    }
  }
}

function movePlayer(p, vx, vy, dt, state) {
  p.vx = vx; p.vy = vy;
  p.x = clamp(p.x + vx * dt, PITCH.x + 8, PITCH.x + PITCH.w - 8);
  p.y = clamp(p.y + vy * dt, PITCH.y + 8, PITCH.y + PITCH.h - 8);
}

function moveTo(p, tx, ty, speed, dt, state) {
  const d = dist(p.x, p.y, tx, ty);
  if (d < 4) { p.vx = 0; p.vy = 0; return; }
  const s = Math.min(speed, (d / dt) * 0.9);
  movePlayer(p, ((tx - p.x) / d) * s, ((ty - p.y) / d) * s, dt, state);
  recoverStamina(p, dt, true);
}

function driftTo(p, tx, ty, speed, dt, state) {
  moveTo(p, tx, ty, speed, dt, state);
}

function chasePoint(p, tx, ty, speed, dt, state) {
  const d = dist(p.x, p.y, tx, ty);
  if (d < 8) return; // run right up to the ball: no deadlock gap
  const s = Math.min(speed, (d / dt) * 0.9);
  p.sprinting = true;
  drainStamina(p, dt, true);
  movePlayer(p, ((tx - p.x) / d) * s, ((ty - p.y) / d) * s, dt, state);
}
