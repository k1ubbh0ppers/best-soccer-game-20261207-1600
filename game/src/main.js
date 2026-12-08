// main.js — the match itself: state, the frame loop, passing, shooting, goals, the clock.
// One job: run the game. It asks the other files to move, think, sound and draw.

import {
  BALL_PASS_SPEED,
  BALL_SHOT_MAX_SPEED,
  BALL_SHOT_MIN_SPEED,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  CROWD_IDLE_LINES,
  FIELD,
  FIELD_CENTER_X,
  FIELD_CENTER_Y,
  GOAL_MOUTH_HALF,
  MATCH_SECONDS,
  WINNING_GOALS,
} from './config.js';
import { createSeededRandom, pickFromList } from './random.js';
import { consumeFrameFlags, createInputState, readMoveDirection } from './input.js';
import { checkGoalScored, distanceBetween, isBallLoose, pointBeyond, stepBall } from './physics.js';
import {
  createTeams,
  dribbleBallWithPlayer,
  movePlayerTowardsPoint,
  nearestPlayerToBall,
  resetPlayersToFormation,
} from './players.js';
import { pickPassTarget, pickShotTarget, shotBeatsKeeper, updateAiPlayers } from './ai.js';
import { buildShotScene, readShotParams } from './shots.js';
import { playClickSound, playCrowdCheer, playKickSound, playWhistleSound, unlockAudio } from './audio.js';
import { renderGame } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_WIDTH;
canvas.height = CANVAS_HEIGHT;

/** The whole match in one object, so every file can read it and none owns it. */
function createMatchState() {
  const players = createTeams();
  return {
    mode: 'title', // 'title' | 'play' | 'goal' | 'fulltime'
    elapsed: 0,
    score: { home: 0, away: 0 },
    players,
    ball: {
      x: FIELD_CENTER_X,
      y: FIELD_CENTER_Y,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      owner: players.home[3],
      trail: [],
    },
    controlled: players.home[3],
    stats: { shotsHome: 0, shotsAway: 0, passesHome: 0, passesAway: 0, goalsHome: 0, goalsAway: 0 },
    banner: null,
    bannerUntil: 0,
    crowdLine: 'A full house at Waves Park for the derby.',
    crowdExcite: 0,
    shotPower: 0,
    shotCharging: false,
    rng: createSeededRandom(1),
    frozen: false,
    shotMode: null,
    goalPauseUntil: 0,
    pendingFullTime: false,
    lastScorer: null,
    idleLineAt: 0,
  };
}

const state = createMatchState();
const input = createInputState(canvas);

// A screenshot scene (?shot=...) replaces live play with a frozen, fixed frame.
const shotParams = readShotParams();
if (shotParams.shot !== null) buildShotScene(state, shotParams.shot, shotParams.seed);

let lastTime = performance.now();

/** One animation frame: read input, move the world, draw it. */
function gameFrame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (!state.frozen) updateMatch(state, dt, now);
  if (state.crowdExcite > 0) state.crowdExcite = Math.max(0, state.crowdExcite - dt * 0.25);

  renderGame(ctx, state, now);
  requestAnimationFrame(gameFrame);
}

/** Advance the match one frame: input, players, ball, goals, clock. */
function updateMatch(state, dt, now) {
  if (state.mode === 'title') {
    if (input.startPressed) startMatch(state);
    consumeFrameFlags(input);
    return;
  }

  if (state.mode === 'fulltime') {
    if (input.startPressed) restartMatch(state);
    consumeFrameFlags(input);
    return;
  }

  if (state.mode === 'goal') {
    // Let the celebration breathe, then kick off again.
    if (now >= state.goalPauseUntil) resumeAfterGoal(state);
    consumeFrameFlags(input);
    return;
  }

  // Mode 'play' from here on.
  unlockAudioIfNeeded();
  tickMatchClock(state, dt);
  updateControlledPlayer(state, dt);
  const aiDecision = updateAiPlayers(state, dt);
  if (aiDecision !== null) applyAiDecision(state, aiDecision);
  updateBallAndPossession(state, dt);
  const scorer = checkGoalScored(state.ball);
  if (scorer !== null) celebrateGoal(state, scorer, now);
  rotateIdleCrowdLine(state, now);
  consumeFrameFlags(input);
}

/** Start the match from the title screen. */
function startMatch(state) {
  state.mode = 'play';
  state.elapsed = 0;
  playClickSound();
}

/** Back to the title screen's kickoff after full time. */
function restartMatch(state) {
  const fresh = createMatchState();
  Object.assign(state, fresh);
  state.mode = 'title';
  playClickSound();
}

/** The match clock: two minutes, then the whistle — or first to three goals. */
export function tickMatchClock(state, dt) {
  state.elapsed += dt;
  if (state.elapsed >= MATCH_SECONDS) {
    state.elapsed = MATCH_SECONDS;
    endMatch(state);
  }
}

/** Full time: whistle, final panel, no more play until restart. */
function endMatch(state) {
  state.mode = 'fulltime';
  state.ball.owner = null;
  state.ball.vx = 0;
  state.ball.vy = 0;
  playWhistleSound(3);
}

/** The human's player: move, sprint, pass on click, charge and release a shot. */
function updateControlledPlayer(state, dt) {
  const player = state.controlled;
  const direction = readMoveDirection(input);
  if (direction.x !== 0 || direction.y !== 0) {
    movePlayerTowardsPoint(
      player,
      { x: player.x + direction.x * 60, y: player.y + direction.y * 60 },
      dt,
      input.sprintHeld,
    );
  } else {
    player.vx = 0;
    player.vy = 0;
    player.sprinting = false;
  }

  // Click: pass towards the click when we have the ball.
  if (input.click !== null && state.ball.owner === player) {
    passToTeammate(state, player, input.click);
  }

  // Space: hold to charge, release to shoot.
  if (input.shootHeld && state.ball.owner === player) {
    state.shotCharging = true;
    state.shotPower = Math.min(1, state.shotPower + dt * 1.4);
  }
  if (input.shootReleased && state.shotCharging) {
    if (state.ball.owner === player) shootAtGoal(state, player, state.shotPower);
    state.shotCharging = false;
    state.shotPower = 0;
  }
  if (!input.shootHeld) {
    state.shotCharging = false;
    state.shotPower = 0;
  }

  // Keep control on the home player nearest the ball when it is loose.
  if (state.ball.owner === null || state.ball.owner.team !== 'home') {
    const nearest = nearestPlayerToBall(state.players.home, state.ball);
    if (nearest !== player && nearest.role !== 'GK') state.controlled = nearest;
  } else if (state.ball.owner.team === 'home') {
    state.controlled = state.ball.owner;
  }
}

/** The ball: dribbled, loose, picked up, or rolling after a pass or shot. */
function updateBallAndPossession(state, dt) {
  const ball = state.ball;
  if (ball.owner !== null) {
    dribbleBallWithPlayer(ball, ball.owner, dt);
    return;
  }
  stepBall(ball, dt);
  if (!isBallLoose(ball)) return;
  // Someone traps it: the nearest player of either team within reach.
  const allPlayers = [...state.players.home, ...state.players.away];
  let trapper = null;
  let trapDistance = Infinity;
  for (const player of allPlayers) {
    const d = distanceBetween(player, ball);
    if (d < trapDistance) {
      trapDistance = d;
      trapper = player;
    }
  }
  if (trapper !== null && trapDistance < 20) {
    ball.owner = trapper;
    ball.vx = 0;
    ball.vy = 0;
    ball.trail = [];
    if (trapper.team === 'home') state.controlled = trapper;
  }
}

/**
 * Pass to the teammate best aligned with the click: the ball travels to meet
 * them, and the receiver's run carries on to the pass.
 */
export function passToTeammate(state, passer, clickPoint) {
  const mates = state.players[passer.team];
  const target = pickPassTarget(passer, mates, clickPoint);
  if (target === null) return;
  const lead = pointBeyond(passer, target, 26);
  const dx = lead.x - state.ball.x;
  const dy = lead.y - state.ball.y;
  const distance = Math.hypot(dx, dy) || 1;
  state.ball.owner = null;
  state.ball.vx = (dx / distance) * BALL_PASS_SPEED;
  state.ball.vy = (dy / distance) * BALL_PASS_SPEED;
  state.ball.vz = 0;
  state.ball.trail = [];
  state.stats[passer.team === 'home' ? 'passesHome' : 'passesAway'] += 1;
  playKickSound(0.4);
}

/**
 * Shoot at the goal: power sets the pace, the ball lifts off the grass, and a
 * close shot beats the keeper more often than a hopeful one.
 */
export function shootAtGoal(state, shooter, power) {
  const target = pickShotTarget(state.rng, shooter.attackDirection);
  const goalX = shooter.attackDirection === 1 ? FIELD.right : FIELD.left;
  const distance = Math.hypot(goalX - state.ball.x, FIELD_CENTER_Y - state.ball.y);
  const speed = BALL_SHOT_MIN_SPEED + (BALL_SHOT_MAX_SPEED - BALL_SHOT_MIN_SPEED) * power;
  // A shot the keeper reads is pushed wide of the far post instead of in.
  const beatsKeeper = shotBeatsKeeper(state.rng, distance);
  const aimY = beatsKeeper ? target.y : FIELD_CENTER_Y + (target.y > FIELD_CENTER_Y ? -1 : 1) * (GOAL_MOUTH_HALF + 30);
  const aimDx = target.x - state.ball.x;
  const aimDy = aimY - state.ball.y;
  const aimLength = Math.hypot(aimDx, aimDy) || 1;
  state.ball.owner = null;
  state.ball.vx = (aimDx / aimLength) * speed;
  state.ball.vy = (aimDy / aimLength) * speed;
  state.ball.vz = 140 + power * 260;
  state.ball.trail = [];
  state.stats[shooter.team === 'home' ? 'shotsHome' : 'shotsAway'] += 1;
  playKickSound(0.6 + power * 0.4);
}

/** A goal: banner, crowd roar, scorer's celebration, then a kickoff. */
function celebrateGoal(state, scorer, now) {
  state.score[scorer] += 1;
  state.stats[scorer === 'home' ? 'goalsHome' : 'goalsAway'] += 1;
  const scorerName = scorer === 'home' ? 'WUXI WAVES' : 'HARBOR REDS';
  state.banner = {
    title: `GOAL!  ${scorerName} ${state.score.home}–${state.score.away}`,
    sub: scorer === 'home' ? 'No. 9 curls it into the far corner!' : 'The Reds silence the North Stand.',
  };
  state.bannerUntil = now + 2200;
  state.crowdLine = scorer === 'home' ? 'GOAL! The North Stand is on its feet!' : 'GOAL! The Harbor end erupts!';
  state.crowdExcite = 1;
  state.lastScorer = scorer;
  for (const player of state.players[scorer]) player.celebrating = true;
  playWhistleSound(2);
  playCrowdCheer();

  if (state.score[scorer] >= WINNING_GOALS) {
    state.mode = 'goal';
    state.goalPauseUntil = now + 2600;
    state.pendingFullTime = true;
    return;
  }
  state.mode = 'goal';
  state.goalPauseUntil = now + 2600;
  state.pendingFullTime = false;
}

/** After the celebration: reset for a kickoff to the team that conceded. */
function resumeAfterGoal(state) {
  const conceded = state.lastScorer === 'home' ? 'away' : 'home';
  resetPlayersToFormation(state.players);
  for (const player of [...state.players.home, ...state.players.away]) player.celebrating = false;
  state.ball.x = FIELD_CENTER_X;
  state.ball.y = FIELD_CENTER_Y;
  state.ball.z = 0;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.vz = 0;
  state.ball.trail = [];
  const kicker = state.players[conceded][3];
  state.ball.owner = kicker;
  state.controlled = conceded === 'home' ? kicker : nearestPlayerToBall(state.players.home, state.ball);
  state.banner = null;
  state.crowdExcite = 0;
  if (state.pendingFullTime) {
    endMatch(state);
    return;
  }
  state.mode = 'play';
}

/** Swap the crowd line every few seconds while the game flows. */
function rotateIdleCrowdLine(state, now) {
  if (state.crowdExcite > 0) return;
  if (now - state.idleLineAt < 9000) return;
  state.idleLineAt = now;
  state.crowdLine = pickFromList(state.rng, CROWD_IDLE_LINES);
}

/** Carry out the away AI's chosen action: shoot, or pass to a random teammate. */
export function applyAiDecision(state, decision) {
  const player = decision.player;
  if (state.ball.owner !== player) return;
  if (decision.action === 'shoot') {
    shootAtGoal(state, player, 0.55 + state.rng() * 0.4);
    return;
  }
  if (decision.action === 'pass') {
    const mates = state.players.away;
    const forward = mates[Math.floor(state.rng() * mates.length)];
    passToTeammate(state, player, { x: forward.x, y: forward.y });
  }
}

let audioUnlocked = false;
function unlockAudioIfNeeded() {
  if (audioUnlocked) return;
  audioUnlocked = true;
  unlockAudio();
}

requestAnimationFrame(gameFrame);
