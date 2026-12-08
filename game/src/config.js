// config.js — every number that defines the match: pitch, teams, rules, speeds.
// One job: hold the constants. Nothing here moves, draws or decides.

export const CANVAS_WIDTH = 960;
export const CANVAS_HEIGHT = 600;

// The playable field, inside the stands and the advertising boards.
export const FIELD = { left: 46, top: 70, right: 914, bottom: 530 };
export const FIELD_CENTER_X = (FIELD.left + FIELD.right) / 2;
export const FIELD_CENTER_Y = (FIELD.top + FIELD.bottom) / 2;

// Goals sit on the left and right touchlines. The mouth is 84 px tall.
export const GOAL_MOUTH_HALF = 42;
export const GOAL_DEPTH = 18;

// A match lasts two minutes of play, or ends early when a team reaches three goals.
export const MATCH_SECONDS = 120;
export const WINNING_GOALS = 3;

// Speeds are pixels per second.
export const PLAYER_WALK_SPEED = 155;
export const PLAYER_SPRINT_SPEED = 235;
export const PLAYER_TIRED_SPEED = 115;
export const BALL_PASS_SPEED = 430;
export const BALL_SHOT_MIN_SPEED = 520;
export const BALL_SHOT_MAX_SPEED = 740;
export const BALL_FRICTION = 1.55;
export const BALL_GRAVITY = 900;

export const PLAYER_RADIUS = 13;
export const BALL_RADIUS = 7;
export const PICKUP_RADIUS = 18;

// Stamina: sprint drains it, walking restores it, empty legs run slow.
export const STAMINA_MAX = 100;
export const STAMINA_SPRINT_DRAIN = 22;
export const STAMINA_REGEN = 11;
export const STAMINA_SPRINT_FLOOR = 18;

// The two original clubs. Home attacks the right-hand goal.
export const HOME_TEAM = {
  key: 'home',
  name: 'Wuxi Waves',
  short: 'WUX',
  shirt: '#2563eb',
  shorts: '#ffffff',
  trim: '#bfdbfe',
  attackDirection: 1,
};

export const AWAY_TEAM = {
  key: 'away',
  name: 'Harbor Reds',
  short: 'HAR',
  shirt: '#dc2626',
  shorts: '#111827',
  trim: '#fecaca',
  attackDirection: -1,
};

// Formation spots, as fractions across the field from a team's own goal.
// [goalkeeper, defender, midfielder, forward, forward]
export const FORMATION = [
  { fx: 0.05, fy: 0.5, role: 'GK', number: 1 },
  { fx: 0.26, fy: 0.28, role: 'DF', number: 4 },
  { fx: 0.48, fy: 0.62, role: 'MF', number: 8 },
  { fx: 0.7, fy: 0.3, role: 'FW', number: 9 },
  { fx: 0.66, fy: 0.74, role: 'FW', number: 11 },
];

// Things the crowd shouts when the ball crosses the line.
export const CROWD_GOAL_LINES = [
  'GOAL! The North Stand is on its feet!',
  'GOAL! Scarves in the air at Waves Park!',
  'GOAL! Listen to that roar!',
  'GOAL! The Harbor end has gone quiet!',
  'GOAL! What a finish — the crowd loves it!',
];

export const CROWD_IDLE_LINES = [
  'The crowd hums along to the drums.',
  'A wave rolls around the stands.',
  'The away fans are singing again.',
  'Kids in the front row wave their flags.',
];
