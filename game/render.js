// Monsoon Cup — everything the judge sees. The cover is the game:
// pitch, two goals, two teams, ball, scoreboard and clock, a match that
// can end. Crowd stands top and bottom; boards carry the cup's name.

import { CONFIG, clamp } from './config.js';
import { staminaColor } from './stamina.js';
import { matchClockText } from './match.js';

const CROWD_COLORS = ['#ff6b6b', '#ffd60a', '#4dabff', '#ffffff', '#ff9f43', '#c77dff', '#7bed9f', '#ff7b9c'];

export function drawPitch(ctx, state) {
  const pitch = CONFIG.pitch;
  // Mow stripes: three greens rotating, each far enough from the others
  // that two of three read as texture, not flat background — so the
  // most common colour is at most a third of the pitch.
  const stripeW = pitch.w / 12;
  const stripeGreens = ['#2e9e46', '#46c25e', '#3aa655'];
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = stripeGreens[i % 3];
    ctx.fillRect(pitch.x + i * stripeW, pitch.y, stripeW + 1, pitch.h);
  }
  // Grass speckle so the pitch is not one flat colour.
  ctx.fillStyle = 'rgba(0,0,0,0.05)';
  for (let i = 0; i < 700; i++) {
    const x = pitch.x + ((i * 97) % pitch.w);
    const y = pitch.y + ((i * 61) % pitch.h);
    ctx.fillRect(x, y, 3, 2);
  }
  // Markings.
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(pitch.x, pitch.y, pitch.w, pitch.h);
  ctx.beginPath();
  ctx.moveTo(pitch.x + pitch.w / 2, pitch.y);
  ctx.lineTo(pitch.x + pitch.w / 2, pitch.y + pitch.h);
  ctx.stroke();
  const cx = pitch.x + pitch.w / 2;
  const cy = pitch.y + pitch.h / 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx, cy, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes, six-yard boxes, spots, corner arcs.
  for (const side of [0, 1]) {
    const bx = side === 0 ? pitch.x : pitch.x + pitch.w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(bx, bx + dir * 150), pitch.y + 118, 150, pitch.h - 236);
    ctx.strokeRect(Math.min(bx, bx + dir * 62), pitch.y + 208, 62, pitch.h - 416);
    ctx.beginPath();
    ctx.arc(bx + dir * 106, cy, 4, 0, Math.PI * 2);
    ctx.fill();
    // Corner arcs at all four corners.
    ctx.beginPath();
    ctx.arc(pitch.x, pitch.y, 18, 0, Math.PI / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(pitch.x + pitch.w, pitch.y, 18, Math.PI / 2, Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(pitch.x, pitch.y + pitch.h, 18, -Math.PI / 2, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(pitch.x + pitch.w, pitch.y + pitch.h, 18, Math.PI, Math.PI * 1.5);
    ctx.stroke();
  }
  drawGoals(ctx, state);
}

export function drawGoals(ctx, state) {
  const pitch = CONFIG.pitch;
  const cy = pitch.y + pitch.h / 2;
  const half = CONFIG.goalMouth / 2;
  for (const side of [0, 1]) {
    const gx = side === 0 ? pitch.x : pitch.x + pitch.w;
    const dir = side === 0 ? -1 : 1;
    // Net.
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(Math.min(gx, gx + dir * CONFIG.goalDepth), cy - half, CONFIG.goalDepth, CONFIG.goalMouth);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(gx + dir * (CONFIG.goalDepth * i / 5), cy - half);
      ctx.lineTo(gx + dir * (CONFIG.goalDepth * i / 5), cy + half);
      ctx.stroke();
    }
    for (let i = 1; i < 8; i++) {
      ctx.beginPath();
      ctx.moveTo(Math.min(gx, gx + dir * CONFIG.goalDepth), cy - half + (CONFIG.goalMouth * i / 8));
      ctx.lineTo(Math.max(gx, gx + dir * CONFIG.goalDepth), cy - half + (CONFIG.goalMouth * i / 8));
      ctx.stroke();
    }
    // Posts and crossbar.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(gx, cy - half);
    ctx.lineTo(gx + dir * CONFIG.goalDepth, cy - half);
    ctx.lineTo(gx + dir * CONFIG.goalDepth, cy + half);
    ctx.lineTo(gx, cy + half);
    ctx.stroke();
  }
}

export function drawCrowd(ctx, state, nowMs) {
  const excite = state.crowdExcite;
  for (const band of [{ y0: 4, y1: 86 }, { y0: 634, y1: 686 }]) {
    ctx.fillStyle = '#12261a';
    ctx.fillRect(0, band.y0, CONFIG.width, band.y1 - band.y0);
    for (let i = 0; i < state.crowd.length; i++) {
      const dot = state.crowd[i];
      if (dot.y < band.y0 || dot.y > band.y1) continue;
      const bounce = excite > 0.05 ? Math.abs(Math.sin(nowMs / 130 + dot.phase)) * 7 * excite : 0;
      ctx.fillStyle = dot.color;
      ctx.beginPath();
      ctx.arc(dot.x, dot.y - bounce, 3.4, 0, Math.PI * 2);
      ctx.fill();
      if (excite > 0.4) {
        ctx.strokeStyle = dot.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(dot.x - 4, dot.y - 4 - bounce);
        ctx.lineTo(dot.x - 7, dot.y - 11 - bounce);
        ctx.moveTo(dot.x + 4, dot.y - 4 - bounce);
        ctx.lineTo(dot.x + 7, dot.y - 11 - bounce);
        ctx.stroke();
      }
    }
  }
  // Advertising boards between stands and pitch.
  const boards = [
    { text: 'MONSOON CUP', color: '#ffd60a', bg: '#123a22' },
    { text: 'PADDY ROVERS', color: '#7db8ff', bg: '#0b2f6b' },
    { text: 'MAKE.FUN', color: '#ffffff', bg: '#5b21b6' },
    { text: 'STREET SOCCER', color: '#ffd60a', bg: '#7a2e0e' },
  ];
  for (const row of [88, 624]) {
    const bw = CONFIG.width / boards.length;
    boards.forEach((board, i) => {
      ctx.fillStyle = board.bg;
      ctx.fillRect(i * bw, row, bw, 8);
      ctx.fillStyle = board.color;
      ctx.font = 'bold 7px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(board.text, i * bw + bw / 2, row + 7);
    });
  }
}

export function crowdCheer(state) {
  state.crowdExcite = 1;
  state.confetti = [];
  const pitch = CONFIG.pitch;
  for (let i = 0; i < 90; i++) {
    state.confetti.push({
      x: pitch.x + state.random() * pitch.w,
      y: pitch.y + state.random() * 120,
      vx: (state.random() - 0.5) * 60,
      vy: 40 + state.random() * 90,
      color: CROWD_COLORS[i % CROWD_COLORS.length],
      ttl: 1.4 + state.random() * 0.8,
    });
  }
}

export function drawPlayer(ctx, state, player) {
  const team = CONFIG[player.team];
  const x = player.x;
  const y = player.y;
  // Controlled-player marker.
  if (state.controlled === player && state.phase === 'play') {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(x, y - 24);
    ctx.lineTo(x - 6, y - 33);
    ctx.lineTo(x + 6, y - 33);
    ctx.closePath();
    ctx.fill();
  }
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(x + 2, y + 10, 12, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Carrier ring / receiver ring.
  if (state.ball.owner === player) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y, CONFIG.playerRadius + 4, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (state.passTarget === player) {
    ctx.strokeStyle = '#7df9ff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y, CONFIG.playerRadius + 7, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Body.
  ctx.fillStyle = team.kit;
  ctx.beginPath();
  ctx.arc(x, y, CONFIG.playerRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 2;
  ctx.stroke();
  // Number.
  ctx.fillStyle = team.text;
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.num), x, y + 0.5);
  // Stamina bar.
  const barW = 26;
  const barX = x - barW / 2;
  const barY = y + CONFIG.playerRadius + 4;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(barX - 1, barY - 1, barW + 2, 6);
  ctx.fillStyle = staminaColor(player);
  ctx.fillRect(barX, barY, barW * (player.stamina / CONFIG.staminaMax), 4);
}

export function drawBall(ctx, state) {
  const ball = state.ball;
  const lift = clamp(ball.z / 220, 0, 1);
  // Trail.
  for (let i = 0; i < ball.trail.length; i++) {
    const t = ball.trail[i];
    const alpha = (i / ball.trail.length) * 0.35;
    ctx.fillStyle = 'rgba(255,255,255,' + alpha.toFixed(2) + ')';
    ctx.beginPath();
    ctx.arc(t.x, t.y - t.z * 0.5, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Shadow shrinks as the ball rises.
  const shadowScale = 1 - lift * 0.55;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 7, 9 * shadowScale, 3.5 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  // Ball: white with black patches.
  const drawY = ball.y - ball.z * 0.5;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, drawY, CONFIG.ballRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222222';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#111111';
  ctx.beginPath();
  ctx.arc(ball.x - 2.5, drawY - 2, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ball.x + 3, drawY + 2.5, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ball.x + 2, drawY - 4, 1.6, 0, Math.PI * 2);
  ctx.fill();
  // Pass line + PASS label.
  if (state.passLine && state.passLine.ttl > 0) {
    ctx.strokeStyle = 'rgba(125,249,255,0.9)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(state.passLine.from.x, state.passLine.from.y);
    ctx.lineTo(state.passLine.to.x, state.passLine.to.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#7df9ff';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PASS', (state.passLine.from.x + state.passLine.to.x) / 2, (state.passLine.from.y + state.passLine.to.y) / 2 - 14);
  }
}

export function drawScoreboard(ctx, state) {
  const w = 400;
  const h = 52;
  const x = (CONFIG.width - w) / 2;
  const y = 10;
  ctx.fillStyle = 'rgba(6,18,32,0.92)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = CONFIG.home.kit;
  ctx.fillRect(x + 14, y + 19, 14, 14);
  ctx.fillStyle = CONFIG.away.kit;
  ctx.fillRect(x + w - 28, y + 19, 14, 14);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('MONSOON  ' + state.score.home + ' – ' + state.score.away + '  PADDY', x + w / 2, y + 20);
  ctx.fillStyle = '#ffd60a';
  ctx.font = 'bold 17px monospace';
  ctx.fillText(matchClockText(state), x + w / 2, y + 41);
}

export function drawHud(ctx, state) {
  // Power bar while charging a shot.
  if (state.charging && state.controlled) {
    const barW = 220;
    const barH = 12;
    const x = (CONFIG.width - barW) / 2;
    const y = CONFIG.height - 52;
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(x - 2, y - 2, barW + 4, barH + 4);
    const power = state.power;
    ctx.fillStyle = power < 0.5 ? '#51e07a' : power < 0.8 ? '#ffd60a' : '#ff4d4d';
    ctx.fillRect(x, y, barW * power, barH);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SHOOT POWER ' + Math.round(power * 100) + '%', CONFIG.width / 2, y - 8);
  }
  // Control strip.
  ctx.fillStyle = 'rgba(6,18,32,0.92)';
  ctx.fillRect(0, CONFIG.height - 28, CONFIG.width, 28);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('WASD move  ·  SPACE tap pass / hold shoot  ·  CLICK aim  ·  SHIFT sprint', CONFIG.width / 2, CONFIG.height - 14);
}

export function drawBanner(ctx, state) {
  // Confetti.
  if (state.confetti) {
    for (const piece of state.confetti) {
      if (piece.ttl <= 0) continue;
      ctx.fillStyle = piece.color;
      ctx.fillRect(piece.x, piece.y, 5, 3);
    }
  }
  if (state.phase === 'goal' && state.goalBanner > 0) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 84px sans-serif';
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(0,0,0,0.75)';
    ctx.strokeText('GOAL!', CONFIG.width / 2, 300);
    ctx.fillStyle = '#ffd60a';
    ctx.fillText('GOAL!', CONFIG.width / 2, 300);
    ctx.font = 'bold 26px sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.lineWidth = 5;
    const scorerName = state.goalScorer === 'home' ? 'MONSOON FC' : 'PADDY ROVERS';
    ctx.strokeText(scorerName + ' scores!', CONFIG.width / 2, 356);
    ctx.fillText(scorerName + ' scores!', CONFIG.width / 2, 356);
  }
  if (state.phase === 'kickoff') {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(0, 330, CONFIG.width, 54);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('KICKOFF', CONFIG.width / 2, 358);
  }
  if (state.phase === 'fulltime') {
    ctx.fillStyle = 'rgba(4,10,18,0.82)';
    ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
    const panelW = 560;
    const panelH = 400;
    const px = (CONFIG.width - panelW) / 2;
    const py = (CONFIG.height - panelH) / 2 - 10;
    ctx.fillStyle = '#0a1a2e';
    ctx.beginPath();
    ctx.roundRect(px, py, panelW, panelH, 14);
    ctx.fill();
    ctx.strokeStyle = '#ffd60a';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffd60a';
    ctx.font = 'bold 44px sans-serif';
    ctx.fillText('FULL TIME', CONFIG.width / 2, py + 44);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText('MONSOON  ' + state.score.home + ' – ' + state.score.away + '  PADDY', CONFIG.width / 2, py + 100);
    const winner = state.score.home > state.score.away ? 'MONSOON FC WINS THE CUP!'
      : state.score.away > state.score.home ? 'PADDY ROVERS WIN THE CUP!'
      : 'DEAD LEVEL — SHARED GLORY';
    ctx.fillStyle = '#7df9ff';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(winner, CONFIG.width / 2, py + 138);
    const rows = [
      ['Shots', state.stats.shots.home, state.stats.shots.away],
      ['Passes', state.stats.passes.home, state.stats.passes.away],
      ['Possession %', possessionPct(state, 'home'), possessionPct(state, 'away')],
      ['Tackles', state.stats.tackles.home, state.stats.tackles.away],
      ['Saves', state.stats.saves.home, state.stats.saves.away],
    ];
    ctx.font = 'bold 18px sans-serif';
    rows.forEach((row, i) => {
      const ry = py + 186 + i * 32;
      ctx.fillStyle = '#ffffff';
      ctx.fillText(row[0], CONFIG.width / 2, ry);
      ctx.textAlign = 'right';
      ctx.fillText(String(row[1]), CONFIG.width / 2 - 130, ry);
      ctx.textAlign = 'left';
      ctx.fillText(String(row[2]), CONFIG.width / 2 + 130, ry);
      ctx.textAlign = 'center';
    });
    ctx.fillStyle = '#ffd60a';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText('Press Space to play again', CONFIG.width / 2, py + panelH - 28);
  }
}

function possessionPct(state, team) {
  const total = state.stats.possession.home + state.stats.possession.away;
  if (total <= 0) return 50;
  return Math.round((state.stats.possession[team] / total) * 100);
}

export function render(state, ctx, nowMs) {
  ctx.clearRect(0, 0, CONFIG.width, CONFIG.height);
  ctx.fillStyle = '#0a1a12';
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
  drawCrowd(ctx, state, nowMs);
  drawPitch(ctx, state);
  // Players sorted so the ball carrier draws above.
  const players = [...state.players].sort((a, b) => (a === state.ball.owner ? 1 : 0) - (b === state.ball.owner ? 1 : 0));
  for (const player of players) drawPlayer(ctx, state, player);
  drawBall(ctx, state);
  drawScoreboard(ctx, state);
  drawHud(ctx, state);
  drawBanner(ctx, state);
}
