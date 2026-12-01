// Every tuning number and colour for LAYANGAN in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below depends on
// the screen size. Bright daytime palette on purpose: blue sky, green rice terraces.

export const FIELD = { width: 1280, height: 720, groundY: 600 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const PLAYER = {
  size: 46,
  accel: 2600,
  maxSpeed: 430,
  drag: 2.6,
  diveSpeed: 780,
  diveSeconds: 0.42,
  diveCooldown: 0.85,
  invulnerable: 1.6,
  startX: 640,
  startY: 300,
};

export const LIVES = 3;

export const ENEMY = {
  size: 42,
  baseSpeed: 95,
  speedPerWave: 16,
  maxSpeed: 320,
  spawnInterval: 2.4,
  spawnIntervalPerWave: -0.16,
  minSpawnInterval: 0.9,
  cutPoints: 100,
  waveBonus: 50,
  maxOnScreen: 9,
};

/** Enemy flight patterns, one per kite. */
export const PATTERN_SINE = 0;
export const PATTERN_ZIGZAG = 1;
export const PATTERN_CIRCLE = 2;
export const PATTERN_DIVER = 3;
export const PATTERN_DRIFTER = 4;

export const ORB = {
  radius: 16,
  points: 25,
  interval: 3.2,
  intervalJitter: 1.6,
  maxOnScreen: 3,
  lifeSeconds: 9,
};

export const MULTIPLIER_MAX = 5;

/** Seconds of banner between waves. */
export const WAVE_PAUSE = 2.6;

export const PALETTE = {
  skyTop: '#5fb2f2',
  skyMid: '#8fd0f8',
  skyLow: '#d8f1fd',
  sun: '#ffd94a',
  sunCore: '#fff3b0',
  cloud: '#ffffff',
  hillFar: '#7cc47f',
  hillNear: '#54a95e',
  terrace1: '#63bd6a',
  terrace2: '#4da854',
  terrace3: '#3d9448',
  terraceLine: '#2c7a37',
  path: '#d9b380',
  trunk: '#7a5230',
  leaf: '#2f8f3e',
  playerKite: '#e63946',
  playerKiteAlt: '#ffb703',
  playerString: '#f4f1de',
  orb: '#7ef0e0',
  orbRing: '#0aa5a0',
  text: '#12303f',
  textLight: '#ffffff',
  panel: 'rgba(18, 48, 63, 0.55)',
  danger: '#ff3b30',
  cutFlash: '#ffe45e',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
export const FONT_DISPLAY = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'layangan.best';

/** Enemy kite looks, one per pattern: shape, body colour, accent colour. */
export const ENEMY_LOOKS = [
  { shape: 'diamond', body: '#7b2fbe', accent: '#ffd60a' },
  { shape: 'delta', body: '#ef6c00', accent: '#ffe082' },
  { shape: 'box', body: '#00838f', accent: '#ff8a80' },
  { shape: 'diamond', body: '#c2185b', accent: '#80d8ff' },
  { shape: 'delta', body: '#33691e', accent: '#fff176' },
];
