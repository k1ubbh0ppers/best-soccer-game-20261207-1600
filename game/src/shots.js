// shots.js — the deterministic screenshot scenes for ?shot=start|play|goal|end.
// One job: build a fixed, frozen match state for each shot, so a screenshot is
// the same every time it is taken. Nothing here is random; the seed only seeds
// the crowd line and the goalkeeper's save flavour.

import { CROWD_GOAL_LINES, FIELD, FIELD_CENTER_X, FIELD_CENTER_Y, MATCH_SECONDS } from './config.js';
import { createSeededRandom, pickFromList } from './random.js';

/** Read ?shot= and ?seed= from the page URL. Defaults to live play, seed 1. */
export function readShotParams() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seed = Number(params.get('seed') || '1') || 1;
  const known = ['start', 'play', 'goal', 'end'];
  return { shot: known.includes(shot) ? shot : null, seed };
}

/**
 * Fill a fresh state with the frozen scene for `shot`, then freeze the clock.
 * Live play never calls this; it only runs when ?shot= is present.
 */
export function buildShotScene(state, shot, seed) {
  const rng = createSeededRandom(seed);
  state.rng = rng;
  state.frozen = true;
  state.shotMode = shot;

  if (shot === 'start') {
    state.mode = 'title';
    state.elapsed = 0;
    state.score = { home: 0, away: 0 };
    state.ball.x = FIELD_CENTER_X;
    state.ball.y = FIELD_CENTER_Y;
    state.ball.z = 0;
    state.ball.vx = 0;
    state.ball.vy = 0;
    state.ball.vz = 0;
    state.ball.owner = state.players.home[3];
    state.ball.trail = [];
    state.banner = {
      title: 'WUXI WAVES  vs  HARBOR REDS',
      sub: 'Kick-off at Waves Park — 2:00, first to 3 wins',
      until: Infinity,
    };
    state.crowdLine = 'A full house at Waves Park for the derby.';
    return;
  }

  if (shot === 'play') {
    state.mode = 'play';
    state.elapsed = 72;
    state.score = { home: 1, away: 0 };
    state.stats = { shotsHome: 4, shotsAway: 2, passesHome: 9, passesAway: 6, goalsHome: 1, goalsAway: 0 };
    // A real attacking move: the Waves No. 9 carries the ball into the Harbor box,
    // a pass trail behind him, both teams spread across the pitch.
    const home = state.players.home;
    const away = state.players.away;
    home[0].x = FIELD.left + 18; home[0].y = FIELD_CENTER_Y - 6;
    home[1].x = 330; home[1].y = 190;
    home[2].x = 520; home[2].y = 400;
    home[3].x = 700; home[3].y = 250;
    home[4].x = 640; home[4].y = 430;
    away[0].x = FIELD.right - 18; away[0].y = FIELD_CENTER_Y + 14;
    away[1].x = 690; away[1].y = 330;
    away[2].x = 560; away[2].y = 210;
    away[3].x = 420; away[3].y = 320;
    away[4].x = 300; away[4].y = 430;
    state.ball.x = 716;
    state.ball.y = 262;
    state.ball.z = 0;
    state.ball.vx = 180;
    state.ball.vy = 40;
    state.ball.vz = 0;
    state.ball.owner = home[3];
    state.ball.trail = [
      { x: 640, y: 300 }, { x: 660, y: 292 }, { x: 680, y: 282 },
      { x: 696, y: 272 }, { x: 708, y: 266 },
    ];
    state.controlled = home[3];
    state.banner = null;
    state.crowdLine = 'The Waves are pressing — the North Stand is singing.';
    return;
  }

  if (shot === 'goal') {
    state.mode = 'goal';
    state.elapsed = 96;
    state.score = { home: 2, away: 1 };
    state.stats = { shotsHome: 7, shotsAway: 5, passesHome: 14, passesAway: 11, goalsHome: 2, goalsAway: 1 };
    // The ball is in the Harbor net; the scorer wheels away, arms up, crowd roaring.
    const home = state.players.home;
    const away = state.players.away;
    home[0].x = FIELD.left + 18; home[0].y = FIELD_CENTER_Y;
    home[1].x = 300; home[1].y = 180;
    home[2].x = 480; home[2].y = 420;
    home[3].x = 820; home[3].y = 330;
    home[4].x = 700; home[4].y = 200;
    away[0].x = FIELD.right - 30; away[0].y = FIELD_CENTER_Y + 44;
    away[1].x = 760; away[1].y = 380;
    away[2].x = 600; away[2].y = 240;
    away[3].x = 460; away[3].y = 300;
    away[4].x = 340; away[4].y = 440;
    state.ball.x = FIELD.right + 8;
    state.ball.y = FIELD_CENTER_Y - 18;
    state.ball.z = 0;
    state.ball.vx = 0;
    state.ball.vy = 0;
    state.ball.vz = 0;
    state.ball.owner = null;
    state.ball.trail = [
      { x: 700, y: 300 }, { x: 760, y: 292 }, { x: 820, y: 288 },
      { x: 880, y: 284 }, { x: 912, y: 282 },
    ];
    state.controlled = home[3];
    state.banner = {
      title: 'GOAL!  WUXI WAVES 2–1',
      sub: 'No. 9 curls it into the far corner!',
      until: Infinity,
    };
    state.crowdLine = pickFromList(rng, CROWD_GOAL_LINES);
    state.crowdExcite = 1;
    return;
  }

  // shot === 'end'
  state.mode = 'fulltime';
  state.elapsed = MATCH_SECONDS;
  state.score = { home: 2, away: 1 };
  state.stats = { shotsHome: 9, shotsAway: 6, passesHome: 21, passesAway: 17, goalsHome: 2, goalsAway: 1 };
  state.ball.x = FIELD_CENTER_X;
  state.ball.y = FIELD_CENTER_Y;
  state.ball.z = 0;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.vz = 0;
  state.ball.owner = null;
  state.ball.trail = [];
  state.banner = null;
  state.crowdLine = 'Full time at Waves Park — the home fans stay to applaud.';
}
