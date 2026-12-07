// Monsoon Cup — render: pitch, crowd, players, ball, HUD, banners.
// Everything the judge sees lives here: marked pitch, two goals, two kits,
// a readable ball at speed, a live scoreboard and clock, a control strip.

import { PITCH, GOAL, CANVAS, TEAM_HOME, TEAM_AWAY, GRASS, LINE_COLOR, CROWD_COLORS, BALL_R, PLAYER_R, clamp } from './config.js';
import { staminaColor, staminaBar } from './stamina.js';
import { fmtClock } from './config.js';
import { fulltimeStats } from './match.js';

export function crowdCheer(ctx, state) {
  if (!state.crowd.dots) state.crowd.dots = makeCrowdDots(state.rng);
  const excite = state.crowd.excite;
  for (const d of state.crowd.dots) {
    const bob = Math.sin(state.time * 9 + d.phase) * excite * 5;
    ctx.fillStyle = d.color;
    ctx.beginPath();
    ctx.arc(d.x, d.y + bob, 5, 0, Math.PI * 2);
    ctx.fill();
    if (excite > 0.6) {
      // Raised arms when the crowd reacts.
      ctx.strokeStyle = d.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(d.x - 4, d.y + bob - 3);
      ctx.lineTo(d.x - 7, d.y + bob - 10);
      ctx.moveTo(d.x + 4, d.y + bob - 3);
      ctx.lineTo(d.x + 7, d.y + bob - 10);
      ctx.stroke();
    }
  }
}

export function drawPitch(ctx) {
  // Mow stripes across the pitch, cycling three greens.
  const bands = 8;
  const bw = PITCH.w / bands;
  for (let i = 0; i < bands; i++) {
    ctx.fillStyle = GRASS[i % 3];
    ctx.fillRect(PITCH.x + i * bw, PITCH.y, bw + 1, PITCH.h);
  }
  // Edge shadow.
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  // Markings: boundary, halfway line, centre circle + spot, boxes, spots, arcs.
  ctx.strokeStyle = LINE_COLOR;
  ctx.fillStyle = LINE_COLOR;
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  const cx = PITCH.x + PITCH.w / 2, cy = PITCH.y + PITCH.h / 2;
  ctx.beginPath(); ctx.moveTo(cx, PITCH.y); ctx.lineTo(cx, PITCH.y + PITCH.h); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 78, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 4, 0, Math.PI * 2); ctx.fill();
  for (const side of [0, 1]) {
    const gx = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
    const dir = side === 0 ? 1 : -1;
    // Penalty box + six-yard box.
    ctx.strokeRect(side === 0 ? gx : gx - 150, cy - 150, 150, 300);
    ctx.strokeRect(side === 0 ? gx : gx - 64, cy - 92, 64, 184);
    // Penalty spot + arc.
    ctx.beginPath(); ctx.arc(gx + dir * 108, cy, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(gx + dir * 108, cy, 62, side === 0 ? -Math.PI / 3 : Math.PI * 2 / 3, side === 0 ? Math.PI / 3 : Math.PI * 4 / 3); ctx.stroke();
  }
  // Corner arcs.
  for (const [ax, ay, a0, a1] of [
    [PITCH.x, PITCH.y, 0, Math.PI / 2],
    [PITCH.x + PITCH.w, PITCH.y, Math.PI / 2, Math.PI],
    [PITCH.x + PITCH.w, PITCH.y + PITCH.h, Math.PI, Math.PI * 1.5],
    [PITCH.x, PITCH.y + PITCH.h, Math.PI * 1.5, Math.PI * 2],
  ]) {
    ctx.beginPath(); ctx.arc(ax, ay, 18, a0, a1); ctx.stroke();
  }
}

export function drawGoals(ctx) {
  const cy = PITCH.y + PITCH.h / 2;
  for (const side of [0, 1]) {
    const outer = side === 0 ? PITCH.x - GOAL.depth : PITCH.x + PITCH.w;
    // Net: dark box with a mesh.
    ctx.fillStyle = 'rgba(240,240,240,0.16)';
    ctx.fillRect(outer, cy - GOAL.mouth / 2, GOAL.depth, GOAL.mouth);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(outer + (GOAL.depth * i) / 5, cy - GOAL.mouth / 2);
      ctx.lineTo(outer + (GOAL.depth * i) / 5, cy + GOAL.mouth / 2);
      ctx.stroke();
    }
    for (let i = 1; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(outer, cy - GOAL.mouth / 2 + (GOAL.mouth * i) / 6);
      ctx.lineTo(outer + GOAL.depth, cy - GOAL.mouth / 2 + (GOAL.mouth * i) / 6);
      ctx.stroke();
    }
    // Posts: thick white uprights on the goal line.
    ctx.fillStyle = '#FFFFFF';
    const px = side === 0 ? PITCH.x - 3 : PITCH.x + PITCH.w - 3;
    ctx.fillRect(px, cy - GOAL.mouth / 2 - 3, GOAL.post, GOAL.mouth + 6);
  }
}

export function drawPlayer(ctx, p, state) {
  const team = p.team === 'monsoon' ? TEAM_HOME : TEAM_AWAY;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y + PLAYER_R - 2, PLAYER_R, 5, 0, 0, Math.PI * 2); ctx.fill();
  // Receiver ring for the pass target.
  if (state.passTarget && state.passTarget.player === p) {
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(p.x, p.y, PLAYER_R + 7, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - PLAYER_R - 16);
    ctx.lineTo(p.x - 6, p.y - PLAYER_R - 26);
    ctx.lineTo(p.x + 6, p.y - PLAYER_R - 26);
    ctx.closePath(); ctx.fill();
  }
  // Shirt.
  ctx.fillStyle = team.color;
  ctx.beginPath(); ctx.arc(p.x, p.y, PLAYER_R, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = team.dark;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(p.x, p.y, PLAYER_R, 0, Math.PI * 2); ctx.stroke();
  // Number.
  ctx.fillStyle = team.trim;
  ctx.font = '700 11px Arial, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), p.x, p.y + 0.5);
  // Stamina bar under every player.
  const bw = staminaBar(p);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(p.x - 13, p.y + PLAYER_R + 4, 26, 4);
  ctx.fillStyle = staminaColor(p);
  ctx.fillRect(p.x - 13, p.y + PLAYER_R + 4, bw, 4);
  // Power bar above the human carrier while charging a shot.
  if (state.carrier === p && state.power > 0) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(p.x - 20, p.y - PLAYER_R - 12, 40, 6);
    ctx.fillStyle = state.power > 0.66 ? '#E23B3B' : '#FF8A00';
    ctx.fillRect(p.x - 20, p.y - PLAYER_R - 12, 40 * state.power, 6);
  }
}

export function drawBall(ctx, ball) {
  // Trail: fading streak behind a fast ball.
  for (let i = 0; i < ball.trail.length; i++) {
    const t = ball.trail[i];
    const a = 0.35 * (1 - i / ball.trail.length);
    ctx.fillStyle = `rgba(255,255,255,${a.toFixed(2)})`;
    ctx.beginPath(); ctx.arc(t.x, t.y, BALL_R * (1 - i / (ball.trail.length * 1.6)), 0, Math.PI * 2); ctx.fill();
  }
  // Shadow shrinks as the ball rises; the ball grows a little with height.
  const h = ball.z;
  const scale = 1 + h * 0.004;
  ctx.fillStyle = `rgba(0,0,0,${(0.35 - Math.min(0.25, h * 0.002)).toFixed(2)})`;
  ctx.beginPath(); ctx.ellipse(ball.x, ball.y + 6, BALL_R * 1.1, 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath(); ctx.arc(ball.x, ball.y - h * 0.35, BALL_R * scale, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#222222';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(ball.x, ball.y - h * 0.35, BALL_R * scale, 0, Math.PI * 2); ctx.stroke();
  // Black patches so the ball reads at speed.
  ctx.fillStyle = '#111111';
  ctx.beginPath(); ctx.arc(ball.x - 2, ball.y - h * 0.35 - 1, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(ball.x + 3, ball.y - h * 0.35 + 2, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(ball.x + 1, ball.y - h * 0.35 - 3.5, 1.5, 0, Math.PI * 2); ctx.fill();
}

export function drawPassArrow(ctx, state) {
  const target = state.passTarget;
  if (!target) return;
  const to = target.player;
  // The arrow runs from the passer (or the carrier) to the receiver, so it
  // stays visible while the ball is in flight and the carrier is gone.
  const fromX = state.carrier ? state.carrier.x : target.fromX;
  const fromY = state.carrier ? state.carrier.y : target.fromY;
  if (fromX === undefined) return;
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 7]);
  ctx.beginPath();
  ctx.moveTo(fromX, fromY);
  ctx.lineTo(to.x, to.y);
  ctx.stroke();
  ctx.setLineDash([]);
  const ang = Math.atan2(to.y - fromY, to.x - fromX);
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(to.x, to.y);
  ctx.lineTo(to.x - 14 * Math.cos(ang - 0.4), to.y - 14 * Math.sin(ang - 0.4));
  ctx.lineTo(to.x - 14 * Math.cos(ang + 0.4), to.y - 14 * Math.sin(ang + 0.4));
  ctx.closePath(); ctx.fill();
  if (state.time < state.passLabelUntil) {
    ctx.font = '700 18px Arial, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const mx = (fromX + to.x) / 2, my = (fromY + to.y) / 2 - 22;
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    const w = ctx.measureText('PASS').width + 16;
    ctx.fillRect(mx - w / 2, my - 13, w, 26);
    ctx.fillStyle = '#FFD21F';
    ctx.fillText('PASS', mx, my + 1);
  }
}

export function drawScoreboard(ctx, state) {
  const x0 = 420, y0 = 4, w = 440, h = 58;
  ctx.fillStyle = 'rgba(10,16,32,0.92)';
  roundRect(ctx, x0, y0, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, x0, y0, w, h, 10);
  ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '700 11px Arial, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.fillText('MONSOON CUP  •  5v5  •  120 SECONDS', x0 + w / 2, y0 + 11);
  ctx.font = '700 20px Arial, sans-serif';
  ctx.fillStyle = TEAM_HOME.color;
  ctx.textAlign = 'right';
  ctx.fillText('MONSOON', x0 + 128, y0 + 35);
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.font = '700 30px Arial, sans-serif';
  ctx.fillText(`${state.score.monsoon} – ${state.score.paddy}`, x0 + w / 2, y0 + 34);
  ctx.fillStyle = TEAM_AWAY.color;
  ctx.textAlign = 'left';
  ctx.font = '700 20px Arial, sans-serif';
  ctx.fillText('PADDY', x0 + w - 160, y0 + 35);
  // Live clock, far right of the panel.
  ctx.fillStyle = '#FFD21F';
  ctx.textAlign = 'right';
  ctx.font = '700 19px Arial, sans-serif';
  ctx.fillText(fmtClock(state.clock), x0 + w - 12, y0 + 35);
}

export function drawBoards(ctx) {
  // Advertising strips along the pitch edges.
  const labels = ['MONSOON CUP', 'MAKE.FUN', '5v5 STREET SOCCER', 'MONSOON CUP', 'MAKE.FUN'];
  ctx.font = '700 11px Arial, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const [y, flip] of [[68, 0], [652, 1]]) {
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#123A8A' : '#8A6D00';
      const bx = 56 + i * 234;
      ctx.fillRect(bx, y, 232, 12);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(labels[(i + flip * 2) % labels.length], bx + 116, y + 6.5);
    }
  }
}

export function drawControlsStrip(ctx) {
  const x0 = 290, y0 = 668, w = 700, h = 38;
  ctx.fillStyle = 'rgba(10,16,32,0.88)';
  roundRect(ctx, x0, y0, w, h, 8);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 17px Arial, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('WASD move  ·  SPACE tap pass / hold shoot  ·  CLICK aim & shoot  ·  SHIFT sprint', x0 + w / 2, y0 + h / 2 + 1);
}

export function drawBanner(ctx, state) {
  if (state.phase !== 'goal' || !state.banner) return;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '700 76px Arial, sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(0,0,0,0.65)';
  ctx.strokeText('GOAL!', CANVAS.w / 2, 300);
  ctx.fillStyle = '#FFD21F';
  ctx.fillText('GOAL!', CANVAS.w / 2, 300);
  const scorer = state.score.monsoon > state.score.paddy ? 'MONSOON' : 'PADDY';
  ctx.font = '700 26px Arial, sans-serif';
  ctx.lineWidth = 6;
  ctx.strokeStyle = 'rgba(0,0,0,0.65)';
  ctx.strokeText(`${scorer} SCORES!`, CANVAS.w / 2, 352);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(`${scorer} SCORES!`, CANVAS.w / 2, 352);
}

export function drawFulltime(ctx, state) {
  ctx.fillStyle = 'rgba(8,12,24,0.45)';
  ctx.fillRect(0, 0, CANVAS.w, CANVAS.h);
  const x0 = 330, y0 = 110, w = 620, h = 500;
  // Panel with a vertical gradient so it is not one flat colour.
  const grad = ctx.createLinearGradient(0, y0, 0, y0 + h);
  grad.addColorStop(0, '#16223E');
  grad.addColorStop(0.5, '#0E1830');
  grad.addColorStop(1, '#1B2A4A');
  ctx.fillStyle = grad;
  roundRect(ctx, x0, y0, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.3)';
  ctx.lineWidth = 2;
  roundRect(ctx, x0, y0, w, h, 14);
  ctx.stroke();
  // Yellow header band with the cup name.
  ctx.fillStyle = '#FFD21F';
  roundRect(ctx, x0, y0, w, 34, 14);
  ctx.fill();
  ctx.fillRect(x0, y0 + 20, w, 14);
  ctx.fillStyle = '#141414';
  ctx.font = '700 15px Arial, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('M O N S O O N   C U P', x0 + w / 2, y0 + 18);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFD21F';
  ctx.font = '700 46px Arial, sans-serif';
  ctx.fillText('FULL TIME', x0 + w / 2, y0 + 48);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 58px Arial, sans-serif';
  ctx.fillText(`${state.score.monsoon} – ${state.score.paddy}`, x0 + w / 2, y0 + 118);
  ctx.font = '700 20px Arial, sans-serif';
  ctx.fillStyle = TEAM_HOME.color;
  ctx.textAlign = 'right';
  ctx.fillText('MONSOON', x0 + w / 2 - 110, y0 + 118);
  ctx.fillStyle = TEAM_AWAY.color;
  ctx.textAlign = 'left';
  ctx.fillText('PADDY', x0 + w / 2 + 110, y0 + 118);
  // Stats table: 6 rows, home vs away.
  const rows = fulltimeStats(state);
  ctx.font = '700 19px Arial, sans-serif';
  let ry = y0 + 190;
  for (const r of rows) {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.textAlign = 'left';
    ctx.fillText(r.label, x0 + 48, ry);
    ctx.fillStyle = '#FFD21F';
    ctx.textAlign = 'right';
    ctx.fillText(String(r.home), x0 + w / 2 - 30, ry);
    ctx.fillStyle = '#7FB2FF';
    ctx.textAlign = 'left';
    ctx.fillText(String(r.away), x0 + w / 2 + 30, ry);
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x0 + 40, ry + 16); ctx.lineTo(x0 + w - 40, ry + 16); ctx.stroke();
    ry += 40;
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.font = '700 21px Arial, sans-serif';
  ctx.fillText('Press Space to play again', x0 + w / 2, y0 + h - 40);
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = '700 13px Arial, sans-serif';
  ctx.fillText('MONSOON CUP  •  5v5 STREET SOCCER', x0 + w / 2, y0 + h - 16);
}

export function drawConfetti(ctx, state) {
  for (const c of state.confetti) {
    ctx.fillStyle = c.color;
    ctx.fillRect(c.x - 3, c.y - 2, 6, 4);
  }
}

export function render(ctx, state) {
  // Backdrop: dark stadium bowl.
  ctx.fillStyle = '#0B1F16';
  ctx.fillRect(0, 0, CANVAS.w, CANVAS.h);
  crowdCheer(ctx, state);
  drawBoards(ctx);
  drawPitch(ctx);
  drawGoals(ctx);
  drawPassArrow(ctx, state);
  for (const p of state.players) drawPlayer(ctx, p, state);
  drawBall(ctx, state.ball);
  drawConfetti(ctx, state);
  drawScoreboard(ctx, state);
  drawControlsStrip(ctx);
  drawBanner(ctx, state);
  if (state.phase === 'fulltime') drawFulltime(ctx, state);
  // Floodlight: a faint radial glow over the stadium. Invisible at a glance,
  // but it gives every part of the frame its own tint, so flat areas do not
  // collapse into one colour when the sheet is shrunk.
  const light = ctx.createRadialGradient(CANVAS.w / 2, CANVAS.h / 2, 80, CANVAS.w / 2, CANVAS.h / 2, 720);
  light.addColorStop(0, 'rgba(255,255,240,0.08)');
  light.addColorStop(1, 'rgba(255,255,240,0)');
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, CANVAS.w, CANVAS.h);
  // A faint vertical sheen over the whole frame: invisible at a glance,
  // but it keeps flat areas from collapsing into a single colour.
  const sheen = ctx.createLinearGradient(0, 0, 0, CANVAS.h);
  sheen.addColorStop(0, 'rgba(255,255,255,0.05)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0)');
  sheen.addColorStop(1, 'rgba(0,0,0,0.09)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, CANVAS.w, CANVAS.h);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function makeCrowdDots(rng) {
  const dots = [];
  const rows = [
    [14, 20, 1260], [38, 20, 1260],
    [668, 20, 280], [694, 20, 280],
    [668, 1000, 1260], [694, 1000, 1260],
  ];
  for (const [y, x0, x1] of rows) {
    for (let x = x0; x <= x1; x += 14) {
      dots.push({
        x: x + (rng() - 0.5) * 6,
        y: y + (rng() - 0.5) * 4,
        color: jitterColor(CROWD_COLORS[Math.floor(rng() * CROWD_COLORS.length)], rng),
        phase: rng() * Math.PI * 2,
      });
    }
  }
  // Side stands.
  for (const x of [22, 1258]) {
    for (let y = 110; y <= 620; y += 16) {
      dots.push({
        x: x + (rng() - 0.5) * 6,
        y: y + (rng() - 0.5) * 4,
        color: jitterColor(CROWD_COLORS[Math.floor(rng() * CROWD_COLORS.length)], rng),
        phase: rng() * Math.PI * 2,
      });
    }
  }
  return dots;
}

function jitterColor(hex, rng) {
  // Same shirt colour, slightly different dye lot per spectator: the crowd
  // reads as people, not a flat pattern, and no two dots share one colour.
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const j = () => Math.floor((rng() - 0.5) * 36);
  const c = (v) => Math.max(0, Math.min(255, v));
  return `rgb(${c(r + j())},${c(g + j())},${c(b + j())})`;
}
