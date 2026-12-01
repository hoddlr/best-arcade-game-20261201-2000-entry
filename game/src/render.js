// Everything drawn on the canvas: the bright daytime sky, the rice terraces below, the
// kites and their strings, orbs, particles, the HUD and the title, banner and game-over
// screens. It reads the world state and draws it; it never changes the rules.

import { FIELD, FONT, FONT_DISPLAY, PALETTE, PLAYER } from './config.js';
import { drawFlyer, drawKite, drawKiteIcon, drawString } from './kites.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_OVER = 2;

const CLOUDS = [
  { x: 120, y: 90, scale: 1.1, speed: 7 },
  { x: 430, y: 150, scale: 0.8, speed: 10 },
  { x: 760, y: 70, scale: 1.3, speed: 6 },
  { x: 1080, y: 170, scale: 0.9, speed: 9 },
  { x: 260, y: 240, scale: 0.7, speed: 12 },
  { x: 980, y: 280, scale: 0.75, speed: 11 },
];

function drawCloud(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = PALETTE.cloud;
  ctx.globalAlpha = 0.92;
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.arc(26, 6, 20, 0, Math.PI * 2);
  ctx.arc(-26, 8, 18, 0, Math.PI * 2);
  ctx.arc(4, -12, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSky(ctx, time) {
  const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
  gradient.addColorStop(0, PALETTE.skyTop);
  gradient.addColorStop(0.55, PALETTE.skyMid);
  gradient.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, FIELD.width, FIELD.groundY + 2);
  // Sun with soft rays, top right.
  const sunX = 1130;
  const sunY = 92;
  ctx.save();
  ctx.translate(sunX, sunY);
  ctx.rotate(time * 0.05);
  ctx.strokeStyle = 'rgba(255, 217, 74, 0.55)';
  ctx.lineWidth = 5;
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * 52, Math.sin(angle) * 52);
    ctx.lineTo(Math.cos(angle) * 68, Math.sin(angle) * 68);
    ctx.stroke();
  }
  ctx.rotate(-time * 0.05);
  ctx.fillStyle = PALETTE.sunCore;
  ctx.beginPath();
  ctx.arc(0, 0, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.sun;
  ctx.beginPath();
  ctx.arc(0, 0, 32, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Clouds drift slowly across the sky.
  for (const cloud of CLOUDS) {
    const x = ((cloud.x + time * cloud.speed) % (FIELD.width + 260)) - 130;
    drawCloud(ctx, x, cloud.y, cloud.scale);
  }
}

function drawTerraces(ctx, time) {
  // Far hill, then three terrace bands down to the bottom of the screen.
  ctx.fillStyle = PALETTE.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, FIELD.groundY);
  ctx.quadraticCurveTo(320, FIELD.groundY - 58, 640, FIELD.groundY - 18);
  ctx.quadraticCurveTo(960, FIELD.groundY + 6, FIELD.width, FIELD.groundY - 34);
  ctx.lineTo(FIELD.width, FIELD.groundY);
  ctx.closePath();
  ctx.fill();
  const bands = [
    { y: FIELD.groundY, height: 34, colour: PALETTE.terrace1 },
    { y: FIELD.groundY + 34, height: 40, colour: PALETTE.terrace2 },
    { y: FIELD.groundY + 74, height: 46, colour: PALETTE.terrace3 },
  ];
  for (const band of bands) {
    ctx.fillStyle = band.colour;
    ctx.fillRect(0, band.y, FIELD.width, band.height);
    ctx.strokeStyle = PALETTE.terraceLine;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, band.y + 2);
    for (let x = 0; x <= FIELD.width; x += 80) {
      ctx.lineTo(x, band.y + 2 + Math.sin(x * 0.01 + band.y) * 3);
    }
    ctx.stroke();
  }
  // A dirt path winding through the lowest terrace.
  ctx.strokeStyle = PALETTE.path;
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(180, FIELD.height);
  ctx.quadraticCurveTo(300, 668, 430, FIELD.height);
  ctx.stroke();
  ctx.lineCap = 'butt';
  // Palm trees at the edges.
  drawPalm(ctx, 60, FIELD.groundY + 30, 1, time);
  drawPalm(ctx, 1220, FIELD.groundY + 44, 0.85, time);
  // A small hut on the far terrace.
  ctx.fillStyle = '#8d5a2b';
  ctx.fillRect(1020, FIELD.groundY - 26, 44, 26);
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.moveTo(1012, FIELD.groundY - 26);
  ctx.lineTo(1042, FIELD.groundY - 46);
  ctx.lineTo(1072, FIELD.groundY - 26);
  ctx.closePath();
  ctx.fill();
}

function drawPalm(ctx, x, y, scale, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.strokeStyle = PALETTE.trunk;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(6, -26, 2, -46);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.leaf;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i += 1) {
    const angle = -Math.PI / 2 + (i - 2.5) * 0.5 + Math.sin(time * 1.2 + i) * 0.04;
    ctx.beginPath();
    ctx.moveTo(2, -46);
    ctx.quadraticCurveTo(
      2 + Math.cos(angle) * 22, -46 + Math.sin(angle) * 22,
      2 + Math.cos(angle) * 34, -46 + Math.sin(angle) * 34 + 10,
    );
    ctx.stroke();
  }
  ctx.restore();
}

function drawOrb(ctx, orb, time) {
  const bob = Math.sin(time * 3 + orb.phase) * 5;
  const pulse = 1 + Math.sin(time * 5 + orb.phase) * 0.08;
  const blink = orb.life < 3 ? (Math.sin(time * 10) > 0 ? 1 : 0.35) : 1;
  ctx.save();
  ctx.globalAlpha = blink;
  ctx.translate(orb.x, orb.y + bob);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = 'rgba(126, 240, 224, 0.25)';
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.orbRing;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 7, time * 2, time * 2 + Math.PI * 1.4);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, state) {
  // Top bar: lives left, score centre, wave right.
  ctx.save();
  ctx.fillStyle = PALETTE.panel;
  ctx.beginPath();
  ctx.roundRect(10, 10, 250, 64, 12);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(FIELD.width - 230, 10, 220, 64, 12);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(FIELD.width / 2 - 190, 10, 380, 64, 12);
  ctx.fill();
  // Lives as little kite icons.
  for (let i = 0; i < 3; i += 1) {
    const x = 44 + i * 44;
    const y = 42;
    if (i < state.lives) drawKiteIcon(ctx, x, y, 30, PALETTE.playerKite, PALETTE.playerKiteAlt);
    else {
      ctx.globalAlpha = 0.3;
      drawKiteIcon(ctx, x, y, 30, '#888888', '#bbbbbb');
      ctx.globalAlpha = 1;
    }
  }
  ctx.fillStyle = PALETTE.textLight;
  ctx.font = `700 15px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('LAYANGAN', 170, 34);
  ctx.font = `400 13px ${FONT}`;
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText('nyawa', 170, 54);
  // Score, big and centred.
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.textLight;
  ctx.font = `800 34px ${FONT_DISPLAY}`;
  ctx.fillText(`SKOR ${state.score.toLocaleString('en-US')}`, FIELD.width / 2, 38);
  ctx.font = `700 16px ${FONT}`;
  ctx.fillStyle = state.multiplier > 1 ? '#ffe45e' : 'rgba(255,255,255,0.75)';
  ctx.fillText(state.multiplier > 1 ? `PENGALI x${state.multiplier}` : 'kumpulkan orb angin', FIELD.width / 2, 62);
  // Wave number.
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.textLight;
  ctx.font = `800 26px ${FONT_DISPLAY}`;
  ctx.fillText(`WAVE ${state.wave}`, FIELD.width - 30, 38);
  ctx.font = `400 14px ${FONT}`;
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  const flying = state.enemies.filter((enemy) => enemy.active && !enemy.cut).length;
  const remaining = flying + state.spawnQueue;
  ctx.fillText(state.waveState === 'banner' ? 'bersiap…' : `${remaining} lawan tersisa`, FIELD.width - 30, 60);
  ctx.restore();
}

function drawBanner(ctx, state) {
  const progress = 1 - state.waveTimer / 2.6;
  const alpha = progress < 0.15 ? progress / 0.15 : progress > 0.8 ? (1 - progress) / 0.2 : 1;
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.textLight;
  ctx.font = `800 72px ${FONT_DISPLAY}`;
  ctx.shadowColor = 'rgba(18, 48, 63, 0.45)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 4;
  ctx.fillText(`WAVE ${state.wave}`, FIELD.width / 2, 300);
  ctx.font = `700 24px ${FONT}`;
  ctx.shadowBlur = 8;
  ctx.fillText(state.wave === 1 ? 'potong tali mereka sebelum talimu terpotong!' : 'lawan makin cepat — jaga talimu!', FIELD.width / 2, 360);
  ctx.restore();
}

function drawTitle(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(18, 48, 63, 0.35)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.textLight;
  ctx.shadowColor = 'rgba(18, 48, 63, 0.5)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 5;
  ctx.font = `800 110px ${FONT_DISPLAY}`;
  ctx.fillText('LAYANGAN', FIELD.width / 2, 240);
  ctx.font = `700 30px ${FONT}`;
  ctx.shadowBlur = 10;
  ctx.fillText('Duel Layang-Layang', FIELD.width / 2, 310);
  ctx.shadowBlur = 0;
  ctx.font = `400 21px ${FONT}`;
  ctx.fillStyle = '#eaf7ff';
  ctx.fillText('Terbang, menyelam, dan potong tali lawan — sebelum tali kamu yang terpotong.', FIELD.width / 2, 368);
  ctx.fillText('Kumpulkan orb angin untuk menaikkan pengali skor sampai x5.', FIELD.width / 2, 398);
  ctx.font = `700 22px ${FONT}`;
  ctx.fillStyle = '#ffe45e';
  ctx.fillText('← → ↑ ↓  atau  WASD  —  terbang      SPASI  —  menyelam & memotong', FIELD.width / 2, 462);
  ctx.fillStyle = '#eaf7ff';
  ctx.font = `400 19px ${FONT}`;
  ctx.fillText('Mouse juga bisa: tahan klik dan layangan mengejar kursor.  P — jeda,  M — bisu.', FIELD.width / 2, 496);
  const pulse = 0.75 + Math.sin(state.time * 3.2) * 0.25;
  ctx.globalAlpha = pulse;
  ctx.font = `800 26px ${FONT_DISPLAY}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText('TEKAN SPASI UNTUK MULAI', FIELD.width / 2, 566);
  ctx.restore();
}

function drawGameOver(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(18, 48, 63, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ff8a80';
  ctx.font = `800 84px ${FONT_DISPLAY}`;
  ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 4;
  ctx.fillText('GAME OVER', FIELD.width / 2, 220);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 26px ${FONT}`;
  ctx.fillText('SKOR AKHIR', FIELD.width / 2, 310);
  ctx.font = `800 76px ${FONT_DISPLAY}`;
  ctx.fillStyle = '#ffe45e';
  ctx.fillText(state.score.toLocaleString('en-US'), FIELD.width / 2, 380);
  ctx.font = `700 24px ${FONT}`;
  ctx.fillStyle = '#eaf7ff';
  ctx.fillText(`Skor terbaik: ${state.best.toLocaleString('en-US')}    •    Wave ${state.wave}`, FIELD.width / 2, 448);
  const pulse = 0.75 + Math.sin(state.time * 3.2) * 0.25;
  ctx.globalAlpha = pulse;
  ctx.font = `800 26px ${FONT_DISPLAY}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText('TEKAN SPASI UNTUK MAIN LAGI', FIELD.width / 2, 540);
  ctx.restore();
}

/** Draw the whole scene for the given world state and screen. */
export function drawScene(ctx, state, screen) {
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawSky(ctx, state.time);
  drawTerraces(ctx, state.time);
  // Rival strings first (behind the kites), then the player's string.
  for (const enemy of state.enemies) {
    if (!enemy.active || enemy.cut) continue;
    drawString(ctx, enemy.string, 'rgba(255, 255, 255, 0.75)', 1.6);
  }
  const player = state.player;
  const stringDanger = state.danger < 110 && screen === SCREEN_PLAY;
  drawString(
    ctx, player.string,
    stringDanger ? PALETTE.danger : PALETTE.playerString,
    stringDanger ? 3 : 2,
  );
  // Orbs.
  for (const orb of state.orbs) {
    if (orb.active) drawOrb(ctx, orb, state.time);
  }
  // Rival kites, tumbling ones included.
  for (const enemy of state.enemies) {
    if (!enemy.active) continue;
    drawKite(ctx, enemy.x, enemy.y, enemy.angle, enemy.size, enemy.look.shape, enemy.look.body, enemy.look.accent, state.time + enemy.phase);
  }
  // The player kite, blinking while invulnerable.
  const blinking = player.invulnerable > 0 && Math.floor(state.time * 12) % 2 === 0;
  if (!blinking) {
    drawKite(ctx, player.x, player.y, player.angle, PLAYER.size, 'diamond', PALETTE.playerKite, PALETTE.playerKiteAlt, state.time);
  }
  // The flyer holding the player's string.
  drawFlyer(ctx, player.anchorX, FIELD.groundY + 62, state.time);
  // Particles and floating score text.
  for (const particle of state.particles) {
    if (!particle.active) continue;
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    ctx.fillStyle = particle.colour;
    ctx.fillRect(particle.x - particle.size / 2, particle.y - particle.size / 2, particle.size, particle.size);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const item of state.floats) {
    if (!item.active) continue;
    ctx.globalAlpha = Math.max(0, Math.min(1, item.life));
    ctx.font = `800 24px ${FONT_DISPLAY}`;
    ctx.fillStyle = item.colour;
    ctx.shadowColor = 'rgba(18, 48, 63, 0.5)';
    ctx.shadowBlur = 6;
    ctx.fillText(item.text, item.x, item.y);
    ctx.shadowBlur = 0;
  }
  ctx.globalAlpha = 1;
  // Cut flash: a bright ring where the string was cut.
  if (state.cutFlash > 0) {
    ctx.globalAlpha = Math.max(0, state.cutFlash / 0.35) * 0.5;
    ctx.fillStyle = PALETTE.cutFlash;
    ctx.beginPath();
    ctx.arc(player.x, player.y + 40, 90, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  drawHud(ctx, state);
  if (screen === SCREEN_TITLE) drawTitle(ctx, state);
  else if (screen === SCREEN_OVER) drawGameOver(ctx, state);
  else if (state.waveState === 'banner') drawBanner(ctx, state);
  // Bottom hint during play.
  if (screen === SCREEN_PLAY) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = `400 14px ${FONT}`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.fillText('SPASI — menyelam & memotong tali  •  P — jeda  •  M — bisu', FIELD.width / 2, FIELD.height - 10);
    ctx.restore();
  }
}

/** Size the canvas to the window while keeping the 1280x720 logical field letterboxed. */
export function fitCanvas(canvas) {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.width = Math.round(FIELD.width * scale * window.devicePixelRatio);
  canvas.height = Math.round(FIELD.height * scale * window.devicePixelRatio);
  canvas.style.width = `${Math.round(FIELD.width * scale)}px`;
  canvas.style.height = `${Math.round(FIELD.height * scale)}px`;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(
    (canvas.width / FIELD.width), 0, 0, (canvas.height / FIELD.height), 0, 0,
  );
  return ctx;
}
