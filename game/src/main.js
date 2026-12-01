// The game loop: a fixed-step simulation over requestAnimationFrame, the three screens
// (title, play, game over), pause and mute, and the ?shot= scenes for screenshots. The
// world state is exposed on window.__layangan so a play-test can read the score, wave and
// lives without guessing from pixels.

import { BEST_KEY, FIELD, STEP } from './config.js';
import { createRandom } from './random.js';
import { ACTION_CONFIRM, ACTION_DIVE, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import { createAudio } from './audio.js';
import { EVENT_CUT, EVENT_DIVE, EVENT_HIT, EVENT_ORB, EVENT_OVER, EVENT_WAVE_CLEAR, createWorld } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, drawScene, fitCanvas } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? Date.now() % 2147483647);
const shotName = params.get('shot');
const random = createRandom(seed);
const world = createWorld(random);
const input = createInput(canvas);
const audio = createAudio();

let screen = SCREEN_TITLE;
let paused = false;
let best = 0;
try {
  best = Number(window.localStorage.getItem(BEST_KEY) ?? 0) || 0;
} catch {
  best = 0;
}
world.state.best = best;

function saveBest() {
  try {
    window.localStorage.setItem(BEST_KEY, String(world.state.best));
  } catch {
    // Private mode or no storage: the best score just lives for this visit.
  }
}

function announce(text) {
  status.textContent = text;
}

function startGame() {
  audio.unlock();
  world.reset();
  world.state.best = best;
  screen = SCREEN_PLAY;
  paused = false;
  announce('Permainan dimulai. Wave 1.');
}

function handleEvents(events) {
  if (events & EVENT_CUT) audio.cut();
  if (events & EVENT_ORB) audio.pop(world.state.multiplier);
  if (events & EVENT_DIVE) audio.dive();
  if (events & EVENT_HIT) audio.snap();
  if (events & EVENT_WAVE_CLEAR) audio.waveClear();
  if (events & EVENT_OVER) {
    audio.gameOver();
    best = Math.max(best, world.state.score);
    world.state.best = best;
    saveBest();
    screen = SCREEN_OVER;
    announce(`Game over. Skor akhir ${world.state.score}. Skor terbaik ${best}.`);
  }
}

function stepGame(actions) {
  if (actions & ACTION_MUTE) {
    const muted = audio.toggleMute();
    announce(muted ? 'Suara dimatikan.' : 'Suara dinyalakan.');
  }
  if (screen === SCREEN_TITLE) {
    world.step(STEP, { x: 0, y: 0 }, false, null, true);
    if (actions & ACTION_CONFIRM) startGame();
    return;
  }
  if (screen === SCREEN_OVER) {
    world.step(STEP, { x: 0, y: 0 }, false, null, true);
    if (actions & ACTION_CONFIRM) startGame();
    return;
  }
  if (actions & ACTION_PAUSE) {
    paused = !paused;
    announce(paused ? 'Jeda.' : 'Lanjut.');
    return;
  }
  if (paused) return;
  const events = world.step(STEP, input.keys(), Boolean(actions & ACTION_DIVE), input.pointerTarget(), false);
  handleEvents(events);
  const speed = Math.hypot(world.state.player.vx, world.state.player.vy);
  audio.setWind(Math.min(1, speed / 700));
}

// Screenshot mode: stage one fixed scene and hold it still for the camera.
if (shotName !== null) {
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  best = staged.best;
  world.state.best = best;
  const ctx = fitCanvas(canvas);
  drawScene(ctx, world.state, screen);
  document.title = `LAYANGAN — shot ${shotName}`;
} else {
  let ctx = fitCanvas(canvas);
  window.addEventListener('resize', () => {
    ctx = fitCanvas(canvas);
  });
  let last = performance.now();
  let accumulator = 0;
  function frame(now) {
    const elapsed = Math.min(0.25, (now - last) / 1000);
    last = now;
    accumulator += elapsed;
    let guard = 0;
    while (accumulator >= STEP && guard < 8) {
      stepGame(input.takeActions());
      accumulator -= STEP;
      guard += 1;
    }
    if (guard === 8) accumulator = 0;
    drawScene(ctx, world.state, screen);
    if (paused && screen === SCREEN_PLAY) {
      ctx.save();
      ctx.fillStyle = 'rgba(18, 48, 63, 0.5)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 64px "Trebuchet MS", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('JEDA', FIELD.width / 2, FIELD.height / 2 - 10);
      ctx.font = '400 20px "Trebuchet MS", system-ui, sans-serif';
      ctx.fillText('Tekan P untuk lanjut', FIELD.width / 2, FIELD.height / 2 + 40);
      ctx.restore();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// Read-only handle for play-tests: score, wave, lives and screen, live.
window.__layangan = {
  get state() {
    return world.state;
  },
  get screen() {
    return screen;
  },
  get paused() {
    return paused;
  },
  start: startGame,
  version: 'layangan-1.0.0',
};
