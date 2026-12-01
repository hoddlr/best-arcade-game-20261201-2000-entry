// The game's rules and state, with no drawing and no browser in it: the player's kite, the
// rival kites and their strings, wind orbs, waves, score, lives and the multiplier. step()
// advances one fixed step and returns what happened as bit flags, so the caller can react
// without the world knowing about screens or sound. Nothing here allocates after createWorld.

import {
  ENEMY, FIELD, LIVES, MULTIPLIER_MAX, ORB, PATTERN_CIRCLE, PATTERN_DIVER,
  PATTERN_DRIFTER, PATTERN_SINE, PATTERN_ZIGZAG, PLAYER, STEP, WAVE_PAUSE,
} from './config.js';
import { ENEMY_LOOKS } from './config.js';
import { pick, range } from './random.js';
import { stringPoints } from './kites.js';

export const EVENT_CUT = 1;
export const EVENT_ORB = 2;
export const EVENT_HIT = 4;
export const EVENT_OVER = 8;
export const EVENT_WAVE_CLEAR = 16;
export const EVENT_DIVE = 32;

const POOL_ENEMIES = 12;
const POOL_ORBS = 4;
const POOL_PARTICLES = 90;
const POOL_FLOATS = 12;
const PATTERNS = [PATTERN_SINE, PATTERN_ZIGZAG, PATTERN_CIRCLE, PATTERN_DIVER, PATTERN_DRIFTER];

function distanceToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const lengthSq = dx * dx + dy * dy;
  let t = lengthSq === 0 ? 0 : ((px - ax) * dx + (py - ay) * dy) / lengthSq;
  t = Math.max(0, Math.min(1, t));
  const cx = ax + t * dx;
  const cy = ay + t * dy;
  return Math.hypot(px - cx, py - cy);
}

function stringDistance(x, y, points) {
  let best = Infinity;
  for (let i = 0; i + 1 < points.length; i += 1) {
    const d = distanceToSegment(x, y, points[i].x, points[i].y, points[i + 1].x, points[i + 1].y);
    if (d < best) best = d;
  }
  return best;
}

export function createWorld(random) {
  const player = {
    x: PLAYER.startX, y: PLAYER.startY, vx: 0, vy: 0, angle: 0,
    diving: 0, diveCooldown: 0, invulnerable: 0,
    anchorX: PLAYER.startX, anchorY: FIELD.groundY + 62, string: [],
  };
  const enemies = [];
  for (let i = 0; i < POOL_ENEMIES; i += 1) {
    enemies.push({
      active: false, pattern: PATTERN_SINE, look: ENEMY_LOOKS[0], x: 0, y: 0, vx: 0, vy: 0,
      angle: 0, speed: 0, size: ENEMY.size, t: 0, age: 0, phase: 0, baseY: 0, centreX: 0, centreY: 0,
      radius: 90, flipTimer: 0, diveTimer: 0, diveTargetX: 0, diveTargetY: 0, diving: false,
      direction: 1, cutTimer: 0, cut: false, escaped: false, anchorX: 0, anchorY: FIELD.groundY + 96,
      string: [],
    });
  }
  const orbs = [];
  for (let i = 0; i < POOL_ORBS; i += 1) {
    orbs.push({ active: false, x: 0, y: 0, t: 0, life: 0, phase: 0 });
  }
  const particles = [];
  for (let i = 0; i < POOL_PARTICLES; i += 1) {
    particles.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, colour: '#ffffff', size: 3 });
  }
  const floats = [];
  for (let i = 0; i < POOL_FLOATS; i += 1) {
    floats.push({ active: false, x: 0, y: 0, text: '', life: 0, colour: '#ffffff' });
  }
  const state = {
    player, enemies, orbs, particles, floats,
    score: 0, best: 0, lives: LIVES, multiplier: 1,
    wave: 1, waveState: 'banner', waveTimer: WAVE_PAUSE,
    spawnQueue: 0, spawnTimer: 0, orbTimer: ORB.interval,
    time: 0, shake: 0, cutFlash: 0, danger: Infinity, over: false,
  };

  function freeEnemy() {
    for (const enemy of enemies) if (!enemy.active) return enemy;
    return null;
  }

  function freeOrb() {
    for (const orb of orbs) if (!orb.active) return orb;
    return null;
  }

  function burst(x, y, colour, count, speed) {
    let made = 0;
    for (const particle of particles) {
      if (made >= count) break;
      if (particle.active) continue;
      const angle = random() * Math.PI * 2;
      const velocity = speed * (0.4 + random() * 0.8);
      particle.active = true;
      particle.x = x;
      particle.y = y;
      particle.vx = Math.cos(angle) * velocity;
      particle.vy = Math.sin(angle) * velocity - 40;
      particle.life = 0.5 + random() * 0.5;
      particle.maxLife = particle.life;
      particle.colour = colour;
      particle.size = 2 + random() * 4;
      made += 1;
    }
  }

  function floatText(x, y, text, colour) {
    for (const item of floats) {
      if (item.active) continue;
      item.active = true;
      item.x = x;
      item.y = y;
      item.text = text;
      item.life = 1.1;
      item.colour = colour;
      return;
    }
  }

  function waveSize(wave) {
    return Math.min(10, 3 + wave);
  }

  function startWave(wave) {
    state.wave = wave;
    state.spawnQueue = waveSize(wave);
    state.spawnTimer = 0.4;
    state.waveState = 'play';
  }

  function spawnEnemy() {
    const enemy = freeEnemy();
    if (enemy === null) return;
    const fromLeft = random() < 0.5;
    const pattern = pick(random, PATTERNS);
    const speed = Math.min(ENEMY.maxSpeed, ENEMY.baseSpeed + ENEMY.speedPerWave * (state.wave - 1) + random() * 30);
    enemy.active = true;
    enemy.pattern = pattern;
    enemy.look = ENEMY_LOOKS[pattern];
    enemy.x = fromLeft ? -60 : FIELD.width + 60;
    enemy.y = range(random, 90, 420);
    enemy.baseY = enemy.y;
    enemy.direction = fromLeft ? 1 : -1;
    enemy.speed = speed;
    enemy.vx = enemy.direction * speed;
    enemy.vy = 0;
    enemy.t = 0;
    enemy.age = 0;
    enemy.phase = random() * Math.PI * 2;
    enemy.centreX = range(random, 300, 980);
    enemy.centreY = range(random, 160, 380);
    enemy.radius = range(random, 70, 130);
    enemy.flipTimer = 0.7;
    enemy.diveTimer = range(random, 0.9, 1.6);
    enemy.diving = false;
    enemy.cut = false;
    enemy.escaped = false;
    enemy.anchorX = enemy.x;
    enemy.string = [];
  }

  function spawnOrb() {
    const orb = freeOrb();
    if (orb === null) return;
    orb.active = true;
    orb.x = range(random, 90, FIELD.width - 90);
    orb.y = range(random, 90, 480);
    orb.t = 0;
    orb.life = ORB.lifeSeconds;
    orb.phase = random() * Math.PI * 2;
  }

  function cutEnemy(enemy) {
    enemy.cut = true;
    enemy.cutTimer = 0.9;
    const points = ENEMY.cutPoints * state.multiplier;
    state.score += points;
    state.cutFlash = 0.35;
    state.shake = 7;
    burst(enemy.x, enemy.y, enemy.look.body, 16, 260);
    burst(enemy.x, enemy.y, '#ffe45e', 8, 180);
    floatText(enemy.x, enemy.y - 30, `POTONG! +${points}`, '#ffe45e');
  }

  function loseLife() {
    state.lives -= 1;
    state.multiplier = 1;
    state.shake = 12;
    player.invulnerable = PLAYER.invulnerable;
    burst(player.x, player.y, '#ff3b30', 18, 280);
    floatText(player.x, player.y - 40, 'TALI TERPOTONG!', '#ff6b6b');
    if (state.lives <= 0) {
      state.over = true;
      if (state.score > state.best) state.best = state.score;
    }
  }

  function reset() {
    player.x = PLAYER.startX;
    player.y = PLAYER.startY;
    player.vx = 0;
    player.vy = 0;
    player.angle = 0;
    player.diving = 0;
    player.diveCooldown = 0;
    player.invulnerable = 0;
    player.anchorX = PLAYER.startX;
    player.string = stringPoints(player.x, player.y + 18, player.anchorX, player.anchorY, 26, 0);
    for (const enemy of enemies) {
      enemy.active = false;
      enemy.cut = false;
      enemy.escaped = false;
    }
    for (const orb of orbs) orb.active = false;
    for (const particle of particles) particle.active = false;
    for (const item of floats) item.active = false;
    state.score = 0;
    state.lives = LIVES;
    state.multiplier = 1;
    state.wave = 1;
    state.waveState = 'banner';
    state.waveTimer = WAVE_PAUSE;
    state.spawnQueue = 0;
    state.spawnTimer = 0;
    state.orbTimer = ORB.interval;
    state.time = 0;
    state.shake = 0;
    state.cutFlash = 0;
    state.danger = Infinity;
    state.over = false;
  }

  function stepPlayer(dt, steer, divePressed, pointer) {
    if (player.diveCooldown > 0) player.diveCooldown -= dt;
    if (player.invulnerable > 0) player.invulnerable -= dt;
    if (player.diving > 0) player.diving -= dt;

    let ax = steer.x * PLAYER.accel;
    let ay = steer.y * PLAYER.accel;
    if (pointer !== null) {
      const dx = pointer.x - player.x;
      const dy = pointer.y - player.y;
      const distance = Math.hypot(dx, dy);
      if (distance > 12) {
        ax = (dx / distance) * PLAYER.accel * 0.9;
        ay = (dy / distance) * PLAYER.accel * 0.9;
      } else {
        ax = 0;
        ay = 0;
      }
    }
    if (player.diving > 0) {
      ax *= 0.25;
      ay = 0;
    }
    player.vx += ax * dt;
    player.vy += ay * dt;
    const drag = Math.exp(-PLAYER.drag * dt);
    player.vx *= drag;
    player.vy *= drag;
    const speed = Math.hypot(player.vx, player.vy);
    const cap = player.diving > 0 ? PLAYER.diveSpeed : PLAYER.maxSpeed;
    if (speed > cap) {
      player.vx = (player.vx / speed) * cap;
      player.vy = (player.vy / speed) * cap;
    }
    if (divePressed && player.diveCooldown <= 0 && player.diving <= 0) {
      player.diving = PLAYER.diveSeconds;
      player.diveCooldown = PLAYER.diveSeconds + PLAYER.diveCooldown;
      player.vy = PLAYER.diveSpeed * 0.85;
      player.vx += (steer.x !== 0 ? steer.x : (player.vx >= 0 ? 1 : -1)) * 160;
      return EVENT_DIVE;
    }
    player.x = Math.max(30, Math.min(FIELD.width - 30, player.x + player.vx * dt));
    player.y = Math.max(56, Math.min(FIELD.groundY - 46, player.y + player.vy * dt));
    player.angle = Math.max(-0.5, Math.min(0.5, player.vx * 0.0011));
    player.anchorX += (player.x - player.anchorX) * Math.min(1, dt * 2.2);
    player.string = stringPoints(player.x, player.y + 18, player.anchorX, player.anchorY, 26, state.time);
    return 0;
  }

  function stepEnemy(enemy, dt) {
    enemy.t += dt;
    enemy.age += dt;
    const speed = enemy.speed;
    if (enemy.pattern === PATTERN_SINE) {
      enemy.x += enemy.vx * dt;
      enemy.y = enemy.baseY + Math.sin(enemy.t * 2 + enemy.phase) * 64;
      enemy.angle = Math.cos(enemy.t * 2 + enemy.phase) * 0.25;
    } else if (enemy.pattern === PATTERN_ZIGZAG) {
      enemy.flipTimer -= dt;
      if (enemy.flipTimer <= 0) {
        enemy.flipTimer = 0.7;
        enemy.vy = -enemy.vy || (random() < 0.5 ? -140 : 140);
        if (enemy.vy === 0) enemy.vy = 140;
      }
      enemy.x += enemy.vx * dt;
      enemy.y += enemy.vy * dt;
      if (enemy.y < 70) { enemy.y = 70; enemy.vy = Math.abs(enemy.vy); }
      if (enemy.y > 480) { enemy.y = 480; enemy.vy = -Math.abs(enemy.vy); }
      enemy.angle = Math.max(-0.4, Math.min(0.4, enemy.vy * 0.0016));
    } else if (enemy.pattern === PATTERN_CIRCLE) {
      const angle = enemy.phase + enemy.t * 1.1 * enemy.direction;
      enemy.x = enemy.centreX + Math.cos(angle) * enemy.radius;
      enemy.y = enemy.centreY + Math.sin(angle) * enemy.radius * 0.62;
      enemy.angle = Math.sin(angle) * 0.3;
      enemy.centreX += enemy.direction * speed * 0.32 * dt;
      if (enemy.centreX < 200) enemy.direction = 1;
      if (enemy.centreX > 1080) enemy.direction = -1;
    } else if (enemy.pattern === PATTERN_DIVER) {
      enemy.diveTimer -= dt;
      if (!enemy.diving && enemy.diveTimer <= 0) {
        enemy.diving = true;
        // Aim at a point on the player's string, halfway down.
        const point = player.string[Math.floor(player.string.length / 2)] ?? { x: player.x, y: player.y + 120 };
        enemy.diveTargetX = point.x;
        enemy.diveTargetY = point.y;
      }
      if (enemy.diving) {
        const dx = enemy.diveTargetX - enemy.x;
        const dy = enemy.diveTargetY - enemy.y;
        const distance = Math.hypot(dx, dy);
        if (distance < 26 || enemy.t > 6) {
          enemy.diving = false;
          enemy.diveTimer = range(random, 1.2, 2.2);
          enemy.t = 0;
        } else {
          enemy.x += (dx / distance) * speed * 2.3 * dt;
          enemy.y += (dy / distance) * speed * 2.3 * dt;
          enemy.angle = Math.max(-0.6, Math.min(0.6, (dx / distance) * 0.5));
        }
      } else {
        enemy.x += enemy.vx * dt;
        enemy.y = enemy.baseY + Math.sin(enemy.t * 1.6 + enemy.phase) * 40;
      }
    } else {
      // Drifter: slow and steady across the sky.
      enemy.x += enemy.vx * dt;
      enemy.y = enemy.baseY + Math.sin(enemy.t + enemy.phase) * 18;
      enemy.angle = Math.sin(enemy.t + enemy.phase) * 0.12;
    }
    enemy.anchorX += (enemy.x - enemy.anchorX) * Math.min(1, dt * 1.6);
    enemy.string = stringPoints(enemy.x, enemy.y + 16, enemy.anchorX, enemy.anchorY, 30, state.time + enemy.phase);
    // Escaped off the far edge, or flown too long without resolving: the wave must end.
    if ((enemy.direction === 1 && enemy.x > FIELD.width + 90) || (enemy.direction === -1 && enemy.x < -90)
      || enemy.age > 24) {
      enemy.active = false;
      enemy.escaped = true;
    }
  }

  /**
   * One fixed step. `steer` is the keyboard vector, `divePressed` a fresh dive press,
   * `pointer` the held pointer target or null, `harmless` keeps the title backdrop safe.
   */
  function step(dt, steer, divePressed, pointer, harmless) {
    let events = 0;
    state.time += dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 30);
    if (state.cutFlash > 0) state.cutFlash -= dt;

    if (state.waveState === 'banner') {
      state.waveTimer -= dt;
      if (state.waveTimer <= 0) startWave(state.wave);
    }

    events |= stepPlayer(dt, steer, divePressed, pointer);

    if (state.waveState === 'play' && !harmless) {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0 && state.spawnQueue > 0) {
        spawnEnemy();
        state.spawnQueue -= 1;
        state.spawnTimer = Math.max(
          ENEMY.minSpawnInterval,
          ENEMY.spawnInterval + ENEMY.spawnIntervalPerWave * (state.wave - 1),
        );
      }
      state.orbTimer -= dt;
      if (state.orbTimer <= 0) {
        spawnOrb();
        state.orbTimer = ORB.interval + random() * ORB.intervalJitter;
      }
    }

    for (const enemy of enemies) {
      if (!enemy.active) continue;
      if (enemy.cut) {
        enemy.cutTimer -= dt;
        enemy.y += 260 * dt;
        enemy.x += enemy.vx * 0.4 * dt;
        enemy.angle += dt * 6;
        if (enemy.cutTimer <= 0) enemy.active = false;
        continue;
      }
      stepEnemy(enemy, dt);
      if (!enemy.active) continue;

      // The player's dive cuts a rival string it crosses.
      if (player.diving > 0 && stringDistance(player.x, player.y, enemy.string) < 30) {
        cutEnemy(enemy);
        events |= EVENT_CUT;
        continue;
      }
      if (harmless || state.over) continue;
      // A rival kite only threatens the player's string while it is diving at it: kites
      // that merely drift across the string slide past it. A mid-air crash always hurts.
      const bodyDistance = Math.hypot(enemy.x - player.x, enemy.y - player.y);
      const stringDistanceToPlayer = enemy.diving
        ? stringDistance(enemy.x, enemy.y, player.string)
        : Infinity;
      if (player.invulnerable <= 0 && player.diving <= 0
        && (stringDistanceToPlayer < 24 || bodyDistance < (enemy.size + PLAYER.size) / 2 - 6)) {
        loseLife();
        events |= EVENT_HIT;
        if (state.over) events |= EVENT_OVER;
      }
    }

    // Nearest real threat to the player: a diving rival on the string, or a rival body
    // closing in. The renderer reddens the string when a diver gets close.
    state.danger = Infinity;
    for (const enemy of enemies) {
      if (!enemy.active || enemy.cut) continue;
      const d = enemy.diving
        ? stringDistance(enemy.x, enemy.y, player.string)
        : Math.hypot(enemy.x - player.x, enemy.y - player.y);
      if (d < state.danger) state.danger = d;
    }

    for (const orb of orbs) {
      if (!orb.active) continue;
      orb.t += dt;
      orb.life -= dt;
      if (orb.life <= 0) {
        orb.active = false;
        continue;
      }
      if (!harmless && !state.over && Math.hypot(orb.x - player.x, orb.y - player.y) < ORB.radius + 26) {
        orb.active = false;
        state.score += ORB.points;
        if (state.multiplier < MULTIPLIER_MAX) state.multiplier += 1;
        burst(orb.x, orb.y, '#7ef0e0', 10, 160);
        floatText(orb.x, orb.y - 24, `+${ORB.points} ANGIN x${state.multiplier}`, '#7ef0e0');
        events |= EVENT_ORB;
      }
    }

    for (const particle of particles) {
      if (!particle.active) continue;
      particle.life -= dt;
      if (particle.life <= 0) {
        particle.active = false;
        continue;
      }
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += 320 * dt;
    }
    for (const item of floats) {
      if (!item.active) continue;
      item.life -= dt;
      item.y -= 34 * dt;
      if (item.life <= 0) item.active = false;
    }

    // Wave cleared: every spawned rival resolved.
    if (state.waveState === 'play' && !harmless && !state.over && state.spawnQueue === 0) {
      let anyFlying = false;
      for (const enemy of enemies) if (enemy.active) { anyFlying = true; break; }
      if (!anyFlying) {
        const bonus = ENEMY.waveBonus * state.wave + 100;
        state.score += bonus;
        floatText(FIELD.width / 2, 300, `WAVE ${state.wave} SELESAI! +${bonus}`, '#ffe45e');
        state.waveState = 'banner';
        state.waveTimer = WAVE_PAUSE;
        state.wave += 1;
        events |= EVENT_WAVE_CLEAR;
      }
    }
    return events;
  }

  reset();
  return { state, reset, step, startWave };
}
