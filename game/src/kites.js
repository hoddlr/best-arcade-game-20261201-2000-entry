// How a kite looks: diamond, delta and box shapes with a bowed tail, and the curved string
// that hangs from it to its anchor on the ground. Pure canvas paths, no images.

import { FIELD } from './config.js';

/**
 * The string from a kite down to its ground anchor, as a quadratic curve that sways with the
 * wind. Returns the sampled points so the world can test crossings against the same line the
 * player sees.
 */
export function stringPoints(x, y, anchorX, anchorY, sway, time) {
  const points = [];
  const segments = 14;
  const midX = (x + anchorX) / 2 + Math.sin(time * 0.9 + y * 0.01) * sway;
  const midY = (y + anchorY) / 2 + 26;
  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    const ix = (1 - t) * (1 - t) * x + 2 * (1 - t) * t * midX + t * t * anchorX;
    const iy = (1 - t) * (1 - t) * y + 2 * (1 - t) * t * midY + t * t * anchorY;
    points.push({ x: ix, y: iy });
  }
  return points;
}

/** Draw a kite's string as a thin curve through its sampled points. */
export function drawString(ctx, points, colour, width) {
  if (points.length === 0) return;
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i].x, points[i].y);
  ctx.stroke();
  ctx.restore();
}

/** The little bowed tail under a kite: a short line with three paper bows. */
function drawTail(ctx, x, y, length, angle, colour, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.strokeStyle = colour;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, length);
  ctx.stroke();
  ctx.fillStyle = colour;
  for (let i = 1; i <= 3; i += 1) {
    const bowY = (length / 3) * i;
    const wiggle = Math.sin(time * 5 + i * 1.7) * 3;
    ctx.beginPath();
    ctx.moveTo(-7 + wiggle, bowY - 4);
    ctx.lineTo(7 + wiggle, bowY - 4);
    ctx.lineTo(0 + wiggle, bowY + 5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Draw one kite at (x, y), tilted by `angle` radians, `size` across. `shape` is diamond,
 * delta or box; `body` and `accent` are its two colours. The tail hangs below the kite and
 * sways with `time`.
 */
export function drawKite(ctx, x, y, angle, size, shape, body, accent, time) {
  const half = size / 2;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(18, 48, 63, 0.65)';
  if (shape === 'delta') {
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(0, -half);
    ctx.lineTo(half * 1.15, half * 0.8);
    ctx.lineTo(0, half * 0.35);
    ctx.lineTo(-half * 1.15, half * 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(0, -half);
    ctx.lineTo(0, half * 0.35);
    ctx.lineTo(-half * 1.15, half * 0.8);
    ctx.closePath();
    ctx.fill();
  } else if (shape === 'box') {
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(-half * 0.85, -half * 0.85);
    ctx.lineTo(half * 0.85, -half * 0.85);
    ctx.lineTo(half * 0.85, half * 0.85);
    ctx.lineTo(-half * 0.85, half * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(-half * 0.85, -half * 0.85);
    ctx.lineTo(half * 0.85, -half * 0.85);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(half * 0.85, half * 0.85);
    ctx.lineTo(-half * 0.85, half * 0.85);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
  } else {
    // Diamond: the classic layang-layang.
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(0, -half);
    ctx.lineTo(half * 0.82, 0);
    ctx.lineTo(0, half);
    ctx.lineTo(-half * 0.82, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(0, -half);
    ctx.lineTo(half * 0.82, 0);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, half);
    ctx.lineTo(-half * 0.82, 0);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
    // Cross spars.
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -half);
    ctx.lineTo(0, half);
    ctx.moveTo(-half * 0.82, 0);
    ctx.lineTo(half * 0.82, 0);
    ctx.stroke();
  }
  drawTail(ctx, 0, half * 0.9, size * 0.85, Math.sin(time * 3) * 0.18, accent, time);
  ctx.restore();
}

/** A tiny kite icon for the lives counter in the corner. */
export function drawKiteIcon(ctx, x, y, size, body, accent) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -size / 2);
  ctx.lineTo(size * 0.4, 0);
  ctx.lineTo(0, size / 2);
  ctx.lineTo(-size * 0.4, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(0, -size / 2);
  ctx.lineTo(size * 0.4, 0);
  ctx.lineTo(0, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(18, 48, 63, 0.5)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

/** The ground anchor: the flyer standing in the field, holding the player's string. */
export function drawFlyer(ctx, x, groundY, time) {
  const bob = Math.sin(time * 2) * 1.5;
  ctx.save();
  ctx.translate(x, groundY + bob);
  // Legs.
  ctx.strokeStyle = '#2d4a2f';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.lineTo(-5, 0);
  ctx.moveTo(0, -14);
  ctx.lineTo(5, 0);
  ctx.stroke();
  // Body: a bright shirt.
  ctx.fillStyle = '#ff6b35';
  ctx.beginPath();
  ctx.moveTo(-7, -30);
  ctx.lineTo(7, -30);
  ctx.lineTo(9, -12);
  ctx.lineTo(-9, -12);
  ctx.closePath();
  ctx.fill();
  // Head with a straw hat.
  ctx.fillStyle = '#f2c29b';
  ctx.beginPath();
  ctx.arc(0, -36, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c15a';
  ctx.beginPath();
  ctx.ellipse(0, -40, 12, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
