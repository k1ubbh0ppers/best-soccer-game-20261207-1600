// players.js — the two teams: who they are, where they stand, how they run.
// One job: build players and move them. No decisions about tactics live here.

import {
  AWAY_TEAM,
  FIELD,
  FIELD_CENTER_Y,
  FORMATION,
  GOAL_MOUTH_HALF,
  HOME_TEAM,
  PLAYER_RADIUS,
  PLAYER_SPRINT_SPEED,
  PLAYER_TIRED_SPEED,
  PLAYER_WALK_SPEED,
  STAMINA_MAX,
  STAMINA_REGEN,
  STAMINA_SPRINT_DRAIN,
  STAMINA_SPRINT_FLOOR,
} from './config.js';
import { distanceBetween } from './physics.js';

/** Build both squads of five in their kickoff spots. Home defends the left goal. */
export function createTeams() {
  const home = FORMATION.map((slot) => makePlayer(HOME_TEAM, slot, false));
  const away = FORMATION.map((slot) => makePlayer(AWAY_TEAM, slot, true));
  return { home, away };
}

function makePlayer(team, slot, mirrored) {
  const x = mirrored
    ? FIELD.right - (slot.fx * (FIELD.right - FIELD.left))
    : FIELD.left + slot.fx * (FIELD.right - FIELD.left);
  const y = FIELD.top + slot.fy * (FIELD.bottom - FIELD.top);
  return {
    team: team.key,
    teamName: team.name,
    shirt: team.shirt,
    shorts: team.shorts,
    trim: team.trim,
    attackDirection: team.attackDirection,
    role: slot.role,
    number: slot.number,
    x,
    y,
    homeX: x,
    homeY: y,
    vx: 0,
    vy: 0,
    stamina: STAMINA_MAX,
    sprinting: false,
    facingX: team.attackDirection,
    facingY: 0,
  };
}

/** Put every player back on their formation spot for a kickoff. */
export function resetPlayersToFormation(players) {
  for (const player of players.home) resetOnePlayer(player);
  for (const player of players.away) resetOnePlayer(player);
}

function resetOnePlayer(player) {
  player.x = player.homeX;
  player.y = player.homeY;
  player.vx = 0;
  player.vy = 0;
  player.stamina = STAMINA_MAX;
  player.sprinting = false;
}

/** The closest player of `team` to the ball. */
export function nearestPlayerToBall(teamPlayers, ball) {
  let best = teamPlayers[0];
  let bestDistance = Infinity;
  for (const player of teamPlayers) {
    const d = distanceBetween(player, ball);
    if (d < bestDistance) {
      bestDistance = d;
      best = player;
    }
  }
  return best;
}

/**
 * Walk a player towards a point at their current pace. Returns true when they arrive.
 * Sprinting costs stamina; tired legs run slow and cannot sprint.
 */
export function movePlayerTowardsPoint(player, target, dt, sprint) {
  const dx = target.x - player.x;
  const dy = target.y - player.y;
  const distance = Math.hypot(dx, dy);
  if (distance < 2) {
    player.vx = 0;
    player.vy = 0;
    player.sprinting = false;
    return true;
  }
  const wantsSprint = sprint && player.stamina > STAMINA_SPRINT_FLOOR;
  let speed = PLAYER_WALK_SPEED;
  if (wantsSprint) speed = PLAYER_SPRINT_SPEED;
  else if (player.stamina < STAMINA_SPRINT_FLOOR) speed = PLAYER_TIRED_SPEED;
  player.sprinting = wantsSprint;
  player.vx = (dx / distance) * speed;
  player.vy = (dy / distance) * speed;
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  player.facingX = dx / distance;
  player.facingY = dy / distance;
  updateStamina(player, dt);
  clampPlayerToPitch(player);
  return distance < 6;
}

/** Chase the ball itself: the shared building block of pressing and pickups. */
export function movePlayerTowardsBall(player, ball, dt, sprint) {
  return movePlayerTowardsPoint(player, { x: ball.x, y: ball.y }, dt, sprint);
}

/** Sprint drains stamina, easing off restores it. Called by every movement step. */
export function updateStamina(player, dt) {
  if (player.sprinting) player.stamina -= STAMINA_SPRINT_DRAIN * dt;
  else player.stamina += STAMINA_REGEN * dt;
  if (player.stamina < 0) player.stamina = 0;
  if (player.stamina > STAMINA_MAX) player.stamina = STAMINA_MAX;
}

/** Players stay on the grass; goalkeepers stay near their own goal line. */
export function clampPlayerToPitch(player) {
  const margin = PLAYER_RADIUS;
  if (player.x < FIELD.left + margin) player.x = FIELD.left + margin;
  if (player.x > FIELD.right - margin) player.x = FIELD.right - margin;
  if (player.y < FIELD.top + margin) player.y = FIELD.top + margin;
  if (player.y > FIELD.bottom - margin) player.y = FIELD.bottom - margin;
  if (player.role === 'GK') {
    const ownGoalX = player.team === 'home' ? FIELD.left : FIELD.right;
    const limit = 70;
    if (Math.abs(player.x - ownGoalX) > limit) {
      player.x = ownGoalX + (player.team === 'home' ? limit : -limit);
    }
    if (Math.abs(player.y - FIELD_CENTER_Y) > GOAL_MOUTH_HALF + 26) {
      player.y = FIELD_CENTER_Y + Math.sign(player.y - FIELD_CENTER_Y) * (GOAL_MOUTH_HALF + 26);
    }
  }
}

/** The controlled player dribbles: the ball rides just ahead of their feet. */
export function dribbleBallWithPlayer(ball, player, dt) {
  const ahead = 16;
  ball.x += (player.x + player.facingX * ahead - ball.x) * Math.min(1, dt * 14);
  ball.y += (player.y + player.facingY * ahead - ball.y) * Math.min(1, dt * 14);
  ball.z = 0;
  ball.vx = player.vx * 0.9;
  ball.vy = player.vy * 0.9;
}
