// The screenshot scenes behind ?shot=cover|cut|tense|over. The cover and game-over scenes
// play the real rules forward from a fresh world, steered by a simple autopilot; the cut
// and tense scenes stage a real world state through the same objects the game uses, then
// the real renderer draws it. The same seed always gives the same frame.

import { ENEMY_LOOKS, FIELD, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const OVER_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;

/** Distance from a point to an enemy's string, using the string the world computed. */
function stringDistance(x, y, points) {
  let best = Infinity;
  for (let i = 0; i + 1 < points.length; i += 1) {
    const ax = points[i].x;
    const ay = points[i].y;
    const bx = points[i + 1].x;
    const by = points[i + 1].y;
    const dx = bx - ax;
    const dy = by - ay;
    const lengthSq = dx * dx + dy * dy;
    let t = lengthSq === 0 ? 0 : ((x - ax) * dx + (y - ay) * dy) / lengthSq;
    t = Math.max(0, Math.min(1, t));
    best = Math.min(best, Math.hypot(x - (ax + t * dx), y - (ay + t * dy)));
  }
  return best;
}

/**
 * Steer the kite: chase the nearest orb, else close in on the nearest rival; dive when a
 * rival string is within reach; back off from a rival kite that gets too close. `skill`
 * widens the dive window and the keep-away distance for the good pilot.
 */
function autopilot(state, skill) {
  const player = state.player;
  let target = null;
  for (const orb of state.orbs) {
    if (orb.active && (target === null || orb.y > target.y)) target = orb;
  }
  let enemy = null;
  let enemyDistance = Infinity;
  for (const rival of state.enemies) {
    if (!rival.active || rival.cut) continue;
    const d = Math.hypot(rival.x - player.x, rival.y - player.y);
    if (d < enemyDistance) {
      enemyDistance = d;
      enemy = rival;
    }
  }
  let dive = false;
  let steerX = 0;
  let steerY = 0;
  if (enemy !== null && enemyDistance < 90 * skill) {
    // Too close to a rival body: back away.
    steerX = player.x < enemy.x ? -1 : 1;
    steerY = player.y < enemy.y ? -1 : 1;
  } else if (target !== null) {
    steerX = target.x > player.x + 10 ? 1 : target.x < player.x - 10 ? -1 : 0;
    steerY = target.y > player.y + 10 ? 1 : target.y < player.y - 10 ? -1 : 0;
  } else if (enemy !== null) {
    steerX = enemy.x > player.x + 10 ? 1 : enemy.x < player.x - 10 ? -1 : 0;
    steerY = enemy.y > player.y + 10 ? 1 : enemy.y < player.y - 10 ? -1 : 0;
  }
  if (enemy !== null && player.diving <= 0 && player.diveCooldown <= 0) {
    const reach = 80 * skill;
    if (stringDistance(player.x, player.y, enemy.string) < reach && player.y < enemy.y + 160) dive = true;
  }
  return { steer: { x: steerX, y: steerY }, dive };
}

function settleStrings(world, steps) {
  for (let i = 0; i < steps; i += 1) world.step(STEP, { x: 0, y: 0 }, false, null, true);
}

/** Stage the cover: decent play until wave two is properly under way, mid-action. */
function stageCover(world) {
  world.reset();
  const limit = 48 / STEP;
  let waveTwoSince = -1;
  for (let i = 0; i < limit; i += 1) {
    const pilot = autopilot(world.state, 1.6);
    if (world.step(STEP, pilot.steer, pilot.dive, null, false) & EVENT_OVER) break;
    if (world.state.wave >= 2 && world.state.waveState === 'play') {
      if (waveTwoSince < 0) waveTwoSince = world.state.time;
      const flying = world.state.enemies.filter((enemy) => enemy.active && !enemy.cut).length;
      if (flying >= 3 && world.state.time - waveTwoSince > 4) break;
    }
  }
  return { screen: SCREEN_PLAY, best: world.state.score };
}

/** Stage the cut: the player mid-dive through a rival string, one rival already tumbling. */
function stageCut(world) {
  world.reset();
  const state = world.state;
  state.score = 650;
  state.multiplier = 3;
  state.wave = 2;
  state.waveState = 'play';
  state.spawnQueue = 2;
  state.player.x = 560;
  state.player.y = 250;
  state.player.vy = 500;
  state.player.diving = 0.3;
  state.cutFlash = 0.3;
  const rivals = state.enemies;
  const first = rivals[0];
  first.active = true;
  first.pattern = 0;
  first.look = ENEMY_LOOKS[0];
  first.x = 620;
  first.y = 210;
  first.baseY = 210;
  first.direction = 1;
  first.speed = 120;
  first.vx = 120;
  first.cut = true;
  first.cutTimer = 0.7;
  first.anchorX = 620;
  const second = rivals[1];
  second.active = true;
  second.pattern = 4;
  second.look = ENEMY_LOOKS[4];
  second.x = 820;
  second.y = 180;
  second.baseY = 180;
  second.direction = -1;
  second.speed = 110;
  second.vx = -110;
  second.anchorX = 820;
  const third = rivals[2];
  third.active = true;
  third.pattern = 1;
  third.look = ENEMY_LOOKS[1];
  third.x = 300;
  third.y = 320;
  third.baseY = 320;
  third.direction = 1;
  third.speed = 130;
  third.vx = 130;
  third.anchorX = 300;
  const orb = state.orbs[0];
  orb.active = true;
  orb.x = 940;
  orb.y = 380;
  orb.life = 8;
  const shout = state.floats[0];
  shout.active = true;
  shout.x = 620;
  shout.y = 170;
  shout.text = 'POTONG! +300';
  shout.life = 1.1;
  shout.colour = '#ffe45e';
  settleStrings(world, 2);
  return { screen: SCREEN_PLAY, best: 650 };
}

/** Stage the tense moment: one life left, low over the terraces, a diver on the string. */
function stageTense(world) {
  world.reset();
  const state = world.state;
  state.score = 980;
  state.multiplier = 2;
  state.lives = 1;
  state.wave = 3;
  state.waveState = 'play';
  state.spawnQueue = 1;
  state.player.x = 640;
  state.player.y = 510;
  state.player.vy = 60;
  const diver = state.enemies[0];
  diver.active = true;
  diver.pattern = 3;
  diver.look = ENEMY_LOOKS[3];
  diver.x = 700;
  diver.y = 430;
  diver.baseY = 430;
  diver.direction = -1;
  diver.speed = 150;
  diver.vx = -150;
  diver.diving = true;
  diver.diveTargetX = 640;
  diver.diveTargetY = 560;
  diver.anchorX = 700;
  const second = state.enemies[1];
  second.active = true;
  second.pattern = 0;
  second.look = ENEMY_LOOKS[0];
  second.x = 420;
  second.y = 190;
  second.baseY = 190;
  second.direction = 1;
  second.speed = 150;
  second.vx = 150;
  second.anchorX = 420;
  const orb = state.orbs[0];
  orb.active = true;
  orb.x = 150;
  orb.y = 200;
  orb.life = 6;
  settleStrings(world, 2);
  // The diver is on the string: mark the danger so the string glows red.
  state.danger = 42;
  return { screen: SCREEN_PLAY, best: 980 };
}

/** Stage game over: a hurried pilot flies into trouble until the last string is cut. */
function stageOver(world) {
  world.reset();
  for (let i = 0; i < OVER_LIMIT_SECONDS / STEP; i += 1) {
    const pilot = autopilot(world.state, 0.5);
    if (world.step(STEP, pilot.steer, pilot.dive, null, false) & EVENT_OVER) break;
  }
  if (!world.state.over) {
    world.state.lives = 0;
    world.state.over = true;
    if (world.state.score > world.state.best) world.state.best = world.state.score;
  }
  return { screen: SCREEN_OVER, best: world.state.best };
}

/**
 * Set `world` to the named scene (cover, cut, tense or over; any other name is the title)
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  if (name === 'cover') return stageCover(world);
  if (name === 'cut') return stageCut(world);
  if (name === 'tense') return stageTense(world);
  if (name === 'over') return stageOver(world);
  world.reset();
  for (let i = 0; i < 5 / STEP; i += 1) world.step(STEP, { x: 0, y: 0 }, false, null, true);
  return { screen: SCREEN_TITLE, best: 0 };
}
