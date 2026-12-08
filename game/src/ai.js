// ai.js — the brains: teammate runs, opponent pressing, goalkeeper dives.
// One job: decide where each non-controlled player goes and when the AI shoots.

import {
  FIELD,
  FIELD_CENTER_Y,
  GOAL_MOUTH_HALF,
} from './config.js';
import { distanceBetween, pointBeyond } from './physics.js';
import { movePlayerTowardsBall, movePlayerTowardsPoint, nearestPlayerToBall } from './players.js';

/**
 * Run one AI frame for every player the human does not control.
 * `controlled` is the human's player; `ballOwner` is the player holding the ball, or null.
 */
export function updateAiPlayers(state, dt) {
  const { players, ball, controlled } = state;
  const ballOwner = ball.owner;
  let decision = null;

  for (const player of players.home) {
    if (player === controlled) continue;
    if (player.role === 'GK') {
      positionGoalkeeper(player, ball, dt);
      continue;
    }
    if (ballOwner && ballOwner.team === 'home') moveTeammateIntoSupport(player, state, dt);
    else if (ballOwner === null) chaseLooseBallIfClosest(player, state, dt);
    else pressBallCarrier(player, state, dt);
  }

  for (const player of players.away) {
    if (player.role === 'GK') {
      positionGoalkeeper(player, ball, dt);
      continue;
    }
    if (ballOwner && ballOwner.team === 'away') {
      if (player === ballOwner) {
        const action = decideAttackWithBall(player, state, dt);
        if (action !== null) decision = { player, action };
      } else moveTeammateIntoSupport(player, state, dt);
    } else if (ballOwner === null) {
      chaseLooseBallIfClosest(player, state, dt);
    } else {
      pressBallCarrier(player, state, dt);
    }
  }
  return decision;
}

/** A goalkeeper shuffles along their line tracking the ball, and dives when it flies in. */
export function positionGoalkeeper(keeper, ball, dt) {
  const ownGoalX = keeper.team === 'home' ? FIELD.left : FIELD.right;
  const ballThreat = ball.owner === null && Math.abs(ball.x - ownGoalX) < 240;
  const targetY = FIELD_CENTER_Y + (ball.y - FIELD_CENTER_Y) * 0.55;
  const sprint = ballThreat && Math.hypot(ball.vx, ball.vy) > 200;
  movePlayerTowardsPoint(keeper, { x: ownGoalX + (keeper.team === 'home' ? 14 : -14), y: targetY }, dt, sprint);
}

/** Teammates spread out and offer a pass: one pushes forward, the rest hold a passing lane. */
export function moveTeammateIntoSupport(player, state, dt) {
  const { ball } = state;
  const owner = ball.owner;
  const forwardRun = player.role === 'FW' && owner !== null;
  const supportX = player.homeX + (ball.x - player.homeX) * 0.35 + (forwardRun ? player.attackDirection * 90 : 0);
  const supportY = player.homeY + (ball.y - player.homeY) * 0.3;
  // Stay out of the ball carrier's way: keep a little distance from them.
  const awayFromOwner = owner !== null && distanceBetween(player, owner) < 46;
  const target = awayFromOwner
    ? pointBeyond(owner, { x: supportX, y: supportY }, 46)
    : { x: supportX, y: supportY };
  movePlayerTowardsPoint(player, target, dt, false);
}

/** The closest player of a team hunts a loose ball; the rest hold their shape. */
export function chaseLooseBallIfClosest(player, state, dt) {
  const teamPlayers = player.team === 'home' ? state.players.home : state.players.away;
  const closest = nearestPlayerToBall(teamPlayers, state.ball);
  if (player === closest) {
    movePlayerTowardsBall(player, state.ball, dt, true);
  } else {
    movePlayerTowardsPoint(player, { x: player.homeX, y: player.homeY }, dt, false);
  }
}

/** The two nearest opponents press the carrier; the rest drop back to their shape. */
export function pressBallCarrier(player, state, dt) {
  const carrier = state.ball.owner;
  if (carrier === null) return;
  const teamPlayers = player.team === 'home' ? state.players.home : state.players.away;
  const sorted = [...teamPlayers]
    .filter((p) => p.role !== 'GK')
    .sort((a, b) => distanceBetween(a, carrier) - distanceBetween(b, carrier));
  const isPresser = sorted[0] === player || sorted[1] === player;
  if (isPresser) {
    movePlayerTowardsBall(player, state.ball, dt, true);
  } else {
    const dropX = player.homeX + (carrier.x - player.homeX) * 0.12;
    movePlayerTowardsPoint(player, { x: dropX, y: player.homeY }, dt, false);
  }
}

/**
 * The away AI with the ball: dribble at the goal, pass when pressed, shoot when in range.
 * Returns 'shoot' | 'pass' | null so main.js can play the matching action.
 */
export function decideAttackWithBall(player, state, dt) {
  const { ball, rng } = state;
  const targetGoalX = FIELD.left;
  const goalDistance = Math.hypot(ball.x - targetGoalX, ball.y - FIELD_CENTER_Y);
  const nearestFoe = nearestPlayerToBall(state.players.home, ball);
  const pressed = distanceBetween(nearestFoe, ball) < 34;

  if (goalDistance < 250 && Math.abs(ball.y - FIELD_CENTER_Y) < GOAL_MOUTH_HALF + 70) {
    if (rng() < 0.55) return 'shoot';
  }
  if (pressed && rng() < 0.5) return 'pass';

  // Otherwise carry the ball towards the goal, steering around the presser.
  const dodgeY = pressed ? (ball.y < FIELD_CENTER_Y ? -1 : 1) * 60 : 0;
  movePlayerTowardsPoint(
    player,
    { x: targetGoalX + 30, y: FIELD_CENTER_Y + dodgeY },
    dt,
    true,
  );
  return null;
}

/** Pick the teammate best placed to receive a pass towards a clicked point. */
export function pickPassTarget(passer, teammates, clickPoint) {
  let best = null;
  let bestScore = -Infinity;
  for (const mate of teammates) {
    if (mate === passer) continue;
    const dx = mate.x - passer.x;
    const dy = mate.y - passer.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 20) continue;
    // Alignment with the click direction matters most; a little forward progress helps.
    const clickDx = clickPoint.x - passer.x;
    const clickDy = clickPoint.y - passer.y;
    const clickLength = Math.hypot(clickDx, clickDy) || 1;
    const alignment = (dx * clickDx + dy * clickDy) / (dist * clickLength);
    const forward = mate.x * passer.attackDirection - passer.x * passer.attackDirection;
    const score = alignment * 2 + Math.min(forward, 120) / 120 - dist / 900;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

/** Where a shot should aim inside the goal mouth: a corner, not the keeper. */
export function pickShotTarget(rng, attackDirection) {
  const goalX = attackDirection === 1 ? FIELD.right : FIELD.left;
  const corner = rng() < 0.5 ? -1 : 1;
  return {
    x: goalX,
    y: FIELD_CENTER_Y + corner * (GOAL_MOUTH_HALF - 10),
  };
}

/** Keep the goalkeeper honest: a shot from close in beats them more often. */
export function shotBeatsKeeper(rng, distanceToGoal) {
  return rng() < Math.min(0.85, 1 - distanceToGoal / 700);
}
