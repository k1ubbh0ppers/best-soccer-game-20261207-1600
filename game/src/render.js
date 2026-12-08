// render.js — everything the eye sees: stands, pitch, players, ball, HUD, banners.
// One job: draw the current state on the canvas. It never changes the state.

import {
  AWAY_TEAM,
  BALL_RADIUS,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  FIELD,
  FIELD_CENTER_X,
  FIELD_CENTER_Y,
  GOAL_DEPTH,
  GOAL_MOUTH_HALF,
  HOME_TEAM,
  MATCH_SECONDS,
  PLAYER_RADIUS,
  WINNING_GOALS,
} from './config.js';

/** Format elapsed seconds as MM:SS for the scoreboard clock. */
export function formatClock(elapsedSeconds) {
  const total = Math.max(0, Math.floor(elapsedSeconds));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

/** Draw the whole frame. `now` is milliseconds, used only for crowd bounce. */
export function renderGame(ctx, state, now) {
  drawStands(ctx, state, now);
  drawPitch(ctx);
  drawGoals(ctx);
  drawPassTrail(ctx, state);
  drawPlayers(ctx, state, now);
  drawBall(ctx, state);
  drawScoreboard(ctx, state);
  drawHud(ctx, state);
  drawBanner(ctx, state);
  if (state.mode === 'title') drawTitleScreen(ctx, state);
  if (state.mode === 'fulltime') drawFullTimePanel(ctx, state);
}

/** The stands: rows of coloured dots that bounce when the crowd is excited. */
function drawStands(ctx, state, now) {
  ctx.fillStyle = '#0b3d2e';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  const bounce = state.crowdExcite > 0 ? Math.sin(now / 90) * 3 * state.crowdExcite : 0;
  const dotColors = ['#f87171', '#fbbf24', '#93c5fd', '#f9fafb', '#34d399', '#f472b6'];
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 96; col++) {
      const x = 8 + col * 10;
      const yTop = 12 + row * 16 + (row === 0 ? bounce * ((col * 7) % 3 === 0 ? 1 : 0) : 0);
      const yBottom = CANVAS_HEIGHT - 14 - row * 16 - (row === 0 ? bounce * ((col * 5) % 3 === 0 ? 1 : 0) : 0);
      ctx.fillStyle = dotColors[(row * 96 + col) % dotColors.length];
      ctx.fillRect(x, yTop, 5, 5);
      ctx.fillRect(x, yBottom, 5, 5);
    }
  }
  // Advertising boards between the stands and the grass.
  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 58, CANVAS_WIDTH, 12);
  ctx.fillRect(0, 530, CANVAS_WIDTH, 12);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 9px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WAVES PARK  •  WUXI  •  MAKE.FUN DERBY', CANVAS_WIDTH / 2, 67);
}

/** Mown stripes, white lines, centre circle, boxes, penalty spots, corner flags. */
function drawPitch(ctx) {
  const { left, top, right, bottom } = FIELD;
  const width = right - left;
  const height = bottom - top;
  // Stripes.
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#22a35c' : '#1d8f4f';
    ctx.fillRect(left + (i * width) / 10, top, width / 10, height);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 2;
  // Boundary.
  ctx.strokeRect(left, top, width, height);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(FIELD_CENTER_X, top);
  ctx.lineTo(FIELD_CENTER_X, bottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(FIELD_CENTER_X, FIELD_CENTER_Y, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(FIELD_CENTER_X, FIELD_CENTER_Y, 3, 0, Math.PI * 2);
  ctx.fill();
  // Penalty areas and six-yard boxes, both ends.
  for (const side of [1, -1]) {
    const edge = side === 1 ? left : right;
    const dir = side === 1 ? 1 : -1;
    ctx.strokeRect(Math.min(edge, edge + dir * 118), FIELD_CENTER_Y - 118, 118, 236);
    ctx.strokeRect(Math.min(edge, edge + dir * 52), FIELD_CENTER_Y - 62, 52, 124);
    ctx.beginPath();
    ctx.arc(edge + dir * 82, FIELD_CENTER_Y, 3, 0, Math.PI * 2);
    ctx.fill();
    // Corner flags.
    for (const cy of [top, bottom]) {
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(edge, cy);
      ctx.lineTo(edge, cy + (cy === top ? 14 : -14));
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(edge, cy + (cy === top ? 14 : -14));
      ctx.lineTo(edge + dir * 10, cy + (cy === top ? 17 : -17));
      ctx.lineTo(edge, cy + (cy === top ? 20 : -20));
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    }
  }
}

/** Two goals with nets, drawn as white frames behind the goal line. */
function drawGoals(ctx) {
  for (const side of [1, -1]) {
    const edge = side === 1 ? FIELD.left : FIELD.right;
    const outerX = edge - side * GOAL_DEPTH;
    const topY = FIELD_CENTER_Y - GOAL_MOUTH_HALF;
    const bottomY = FIELD_CENTER_Y + GOAL_MOUTH_HALF;
    // Net.
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(Math.min(edge, outerX), topY, GOAL_DEPTH, GOAL_MOUTH_HALF * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(Math.min(edge, outerX) + (i * GOAL_DEPTH) / 4, topY);
      ctx.lineTo(Math.min(edge, outerX) + (i * GOAL_DEPTH) / 4, bottomY);
      ctx.stroke();
    }
    for (let i = 1; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(Math.min(edge, outerX), topY + (i * GOAL_MOUTH_HALF * 2) / 6);
      ctx.lineTo(Math.max(edge, outerX), topY + (i * GOAL_MOUTH_HALF * 2) / 6);
      ctx.stroke();
    }
    // Posts and crossbar.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(edge, topY);
    ctx.lineTo(edge, bottomY);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(edge, topY, 3, 0, Math.PI * 2);
    ctx.arc(edge, bottomY, 3, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  }
}

/** The fading dotted line a pass or a shot just travelled along. */
function drawPassTrail(ctx, state) {
  const trail = state.ball.trail;
  if (trail.length < 2 || state.ball.owner !== null) return;
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2;
  ctx.setLineDash([2, 7]);
  ctx.beginPath();
  ctx.moveTo(trail[0].x, trail[0].y);
  for (const point of trail) ctx.lineTo(point.x, point.y);
  ctx.stroke();
  ctx.setLineDash([]);
}

/** Both teams, shirts and numbers, with a ring under the controlled player. */
function drawPlayers(ctx, state, now) {
  for (const player of [...state.players.home, ...state.players.away]) {
    drawPlayer(ctx, player, player === state.controlled && state.mode === 'play', now);
  }
}

function drawPlayer(ctx, player, isControlled, now) {
  // Soft shadow under the boots.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(player.x, player.y + PLAYER_RADIUS - 2, PLAYER_RADIUS, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  if (isControlled) {
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, PLAYER_RADIUS + 6, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Shirt.
  ctx.fillStyle = player.shirt;
  ctx.beginPath();
  ctx.arc(player.x, player.y, PLAYER_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = player.trim;
  ctx.lineWidth = 2;
  ctx.stroke();
  // Number.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.number), player.x, player.y + 0.5);
  // Stamina ring: a thin arc that shrinks as the player tires.
  if (player.stamina < 99) {
    ctx.strokeStyle = player.stamina < 25 ? '#ef4444' : '#facc15';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(player.x, player.y, PLAYER_RADIUS + 3, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * player.stamina) / 100);
    ctx.stroke();
  }
  // Goal celebration: the scorer jumps.
  if (stateCelebrating(player, now)) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('★', player.x, player.y - PLAYER_RADIUS - 10);
  }
}

function stateCelebrating(player, now) {
  void now;
  return player.celebrating === true;
}

/** The ball, its shadow, and the lift that shows a shot rising off the grass. */
function drawBall(ctx, state) {
  const ball = state.ball;
  // Shadow stays on the grass; the ball rises above it when z > 0.
  const shadowScale = 1 - Math.min(0.45, ball.z / 300);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 3, BALL_RADIUS * shadowScale + 2, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  const ballY = ball.y - ball.z;
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(ball.x, ballY, BALL_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Classic pentagon patches, so the ball reads at speed.
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.arc(ball.x, ballY, 2.4, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(ball.x + Math.cos(angle) * 5, ballY + Math.sin(angle) * 5, 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** The scoreboard: teams, score, clock and match length, across the top. */
function drawScoreboard(ctx, state) {
  const boardW = 420;
  const boardX = (CANVAS_WIDTH - boardW) / 2;
  ctx.fillStyle = 'rgba(17,24,39,0.92)';
  ctx.fillRect(boardX, 0, boardW, 40);
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 2;
  ctx.strokeRect(boardX, 0, boardW, 40);
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillStyle = HOME_TEAM.shirt;
  ctx.fillText(`WUX`, boardX + 108, 21);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`${state.score.home}  –  ${state.score.away}`, boardX + 210, 21);
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = AWAY_TEAM.shirt;
  ctx.fillText(`HAR`, boardX + 318, 21);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'center';
  // Clock sits under the score, small.
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText(`${formatClock(state.elapsed)}  •  ${MATCH_SECONDS / 60}:00 match, first to ${WINNING_GOALS}`, boardX + 210, 36);
  // Team colour chips on the board edges.
  ctx.fillStyle = HOME_TEAM.shirt;
  ctx.fillRect(boardX + 4, 6, 10, 28);
  ctx.fillStyle = AWAY_TEAM.shirt;
  ctx.fillRect(boardX + boardW - 14, 6, 10, 28);
}

/** Bottom HUD: stamina of the controlled player, shot power, crowd line, hints. */
function drawHud(ctx, state) {
  const controlled = state.controlled;
  // Stamina bar.
  ctx.fillStyle = 'rgba(17,24,39,0.85)';
  ctx.fillRect(46, 556, 220, 30);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('STAMINA', 54, 571);
  const staminaWidth = 120 * (controlled ? controlled.stamina / 100 : 0);
  ctx.fillStyle = '#374151';
  ctx.fillRect(118, 564, 120, 10);
  ctx.fillStyle = controlled && controlled.stamina < 25 ? '#ef4444' : '#22c55e';
  ctx.fillRect(118, 564, staminaWidth, 10);

  // Shot power bar, only while charging.
  if (state.shotPower > 0 && state.mode === 'play') {
    ctx.fillStyle = 'rgba(17,24,39,0.85)';
    ctx.fillRect(370, 556, 220, 30);
    ctx.fillStyle = '#f8fafc';
    ctx.fillText('SHOT POWER', 378, 571);
    ctx.fillStyle = '#374151';
    ctx.fillRect(462, 564, 110, 10);
    ctx.fillStyle = state.shotPower > 0.75 ? '#ef4444' : '#facc15';
    ctx.fillRect(462, 564, 110 * state.shotPower, 10);
  }

  // Crowd line, bottom right.
  ctx.fillStyle = 'rgba(17,24,39,0.85)';
  ctx.fillRect(620, 556, 294, 30);
  ctx.fillStyle = '#fde68a';
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(state.crowdLine, 630, 571);

  // Controls hint, under the pitch on the title screen only.
  if (state.mode === 'title') return;
  ctx.fillStyle = 'rgba(248,250,252,0.75)';
  ctx.font = '11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WASD / arrows move  •  Shift sprint  •  Click to pass  •  Hold Space, release to shoot  •  R restart', CANVAS_WIDTH / 2, 598);
}

/** A big centre banner: goal celebrations and kick-off announcements. */
function drawBanner(ctx, state) {
  const banner = state.banner;
  if (!banner) return;
  ctx.fillStyle = 'rgba(17,24,39,0.88)';
  const bannerW = 560;
  ctx.fillRect((CANVAS_WIDTH - bannerW) / 2, 210, bannerW, 96);
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 3;
  ctx.strokeRect((CANVAS_WIDTH - bannerW) / 2, 210, bannerW, 96);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(banner.title, CANVAS_WIDTH / 2, 246);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '16px sans-serif';
  ctx.fillText(banner.sub, CANVAS_WIDTH / 2, 282);
}

/** Title screen overlay: name, teams, rules, how to play. */
function drawTitleScreen(ctx, state) {
  void state;
  ctx.fillStyle = 'rgba(4,20,12,0.72)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 52px sans-serif';
  ctx.fillText('WAVES PARK DERBY', CANVAS_WIDTH / 2, 150);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('Wuxi Waves  vs  Harbor Reds', CANVAS_WIDTH / 2, 200);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = '#d1fae5';
  ctx.fillText('A 2-minute, 5-a-side derby. First to 3 goals wins — or the whistle at 2:00 decides it.', CANVAS_WIDTH / 2, 246);
  ctx.fillText('You control the ringed blue player. Your mates run for you; the Reds press hard.', CANVAS_WIDTH / 2, 272);
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('WASD / arrows — move      Shift — sprint (watch stamina)', CANVAS_WIDTH / 2, 330);
  ctx.fillText('Click — pass towards the click      Hold Space — charge a shot, release to shoot', CANVAS_WIDTH / 2, 358);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('Click or press Enter to kick off', CANVAS_WIDTH / 2, 420);
}

/** Full-time panel: final score and the match statistics. */
function drawFullTimePanel(ctx, state) {
  ctx.fillStyle = 'rgba(4,20,12,0.78)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  const panelW = 520;
  const panelX = (CANVAS_WIDTH - panelW) / 2;
  ctx.fillStyle = '#111827';
  ctx.fillRect(panelX, 130, panelW, 300);
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 3;
  ctx.strokeRect(panelX, 130, panelW, 300);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('FULL TIME', CANVAS_WIDTH / 2, 168);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 26px sans-serif';
  const winner =
    state.score.home > state.score.away
      ? 'Wuxi Waves win the derby!'
      : state.score.away > state.score.home
        ? 'Harbor Reds take the derby.'
        : 'Honours even at Waves Park.';
  ctx.fillText(`Wuxi Waves ${state.score.home} – ${state.score.away} Harbor Reds`, CANVAS_WIDTH / 2, 212);
  ctx.fillStyle = '#fde68a';
  ctx.font = '18px sans-serif';
  ctx.fillText(winner, CANVAS_WIDTH / 2, 246);
  const stats = state.stats;
  ctx.fillStyle = '#f8fafc';
  ctx.font = '16px sans-serif';
  ctx.fillText(`Shots   ${stats.shotsHome} – ${stats.shotsAway}`, CANVAS_WIDTH / 2, 292);
  ctx.fillText(`Passes   ${stats.passesHome} – ${stats.passesAway}`, CANVAS_WIDTH / 2, 322);
  ctx.fillText(`Played   ${formatClock(state.elapsed)}  •  First to ${WINNING_GOALS} or 2:00`, CANVAS_WIDTH / 2, 352);
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('Press R or click to play again', CANVAS_WIDTH / 2, 398);
}
