// physics.js — the ball: how it rolls, flies, bounces and crosses the line.
// One job: move the ball and say whether a goal happened. No players, no AI.

import {
  BALL_FRICTION,
  BALL_GRAVITY,
  FIELD,
  GOAL_MOUTH_HALF,
  FIELD_CENTER_Y,
} from './config.js';

/** Advance the ball one frame. dt is seconds. The ball keeps its height (z) in the air. */
export function stepBall(ball, dt) {
  // Remember where the ball has been, so the renderer can draw a pass trail.
  ball.trail.push({ x: ball.x, y: ball.y });
  if (ball.trail.length > 14) ball.trail.shift();

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;

  // Gravity pulls a lifted ball back to the grass; it bounces once, softly.
  if (ball.z > 0 || ball.vz !== 0) {
    ball.vz -= BALL_GRAVITY * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      if (Math.abs(ball.vz) > 120) ball.vz = -ball.vz * 0.42;
      else ball.vz = 0;
    }
  }

  // Rolling friction slows the ball on the grass; a ball in the air keeps its pace.
  const friction = ball.z > 1 ? 0.25 : BALL_FRICTION;
  const slow = Math.exp(-friction * dt);
  ball.vx *= slow;
  ball.vy *= slow;
  if (Math.hypot(ball.vx, ball.vy) < 4) {
    ball.vx = 0;
    ball.vy = 0;
  }

  bounceBallOffWalls(ball);
}

/** Keep the ball inside the pitch, except through a goal mouth. */
export function bounceBallOffWalls(ball) {
  const top = FIELD.top;
  const bottom = FIELD.bottom;
  if (ball.y < top) {
    ball.y = top;
    ball.vy = Math.abs(ball.vy) * 0.55;
  }
  if (ball.y > bottom) {
    ball.y = bottom;
    ball.vy = -Math.abs(ball.vy) * 0.55;
  }
  const inMouth = Math.abs(ball.y - FIELD_CENTER_Y) < GOAL_MOUTH_HALF;
  if (ball.x < FIELD.left && !inMouth) {
    ball.x = FIELD.left;
    ball.vx = Math.abs(ball.vx) * 0.5;
  }
  if (ball.x > FIELD.right && !inMouth) {
    ball.x = FIELD.right;
    ball.vx = -Math.abs(ball.vx) * 0.5;
  }
}

/**
 * Which goal, if any, the ball has crossed: 'home' when it enters the right-hand
 * goal (the Waves score), 'away' when it enters the left-hand goal, null otherwise.
 */
export function checkGoalScored(ball) {
  const inMouth = Math.abs(ball.y - FIELD_CENTER_Y) < GOAL_MOUTH_HALF;
  if (!inMouth) return null;
  if (ball.x < FIELD.left - 4) return 'away';
  if (ball.x > FIELD.right + 4) return 'home';
  return null;
}

/** True when the ball is rolling loose on the grass, slow enough to trap. */
export function isBallLoose(ball) {
  return ball.owner === null && ball.z < 8 && Math.hypot(ball.vx, ball.vy) < 260;
}

/** Distance between two points on the pitch. */
export function distanceBetween(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** A point pushed a little past `from` towards `to`, for a pass target or a shot. */
export function pointBeyond(from, to, extra) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy) || 1;
  return { x: to.x + (dx / length) * extra, y: to.y + (dy / length) * extra };
}
