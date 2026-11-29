// Tumbleworks — rendering. One clear job: draw the world on the canvas. Sky, hills,
// ground, every body with its own material look, ropes, particles, shake and flash.
// The DOM toolbar and panels live in index.html; this file only draws the canvas.

import { WORLD, PALETTE } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, time) {
  const g = ctx.createLinearGradient(0, 0, 0, WORLD.height);
  g.addColorStop(0, PALETTE.skyTop);
  g.addColorStop(0.55, PALETTE.skyMid);
  g.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);
  // sun with a soft glow
  const sg = ctx.createRadialGradient(1120, 110, 10, 1120, 110, 90);
  sg.addColorStop(0, 'rgba(255, 217, 77, 0.95)');
  sg.addColorStop(0.4, 'rgba(255, 217, 77, 0.45)');
  sg.addColorStop(1, 'rgba(255, 217, 77, 0)');
  ctx.fillStyle = sg;
  ctx.fillRect(1010, 0, 220, 220);
  ctx.fillStyle = PALETTE.sun;
  ctx.beginPath();
  ctx.arc(1120, 110, 42, 0, Math.PI * 2);
  ctx.fill();
  // drifting clouds
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  const clouds = [
    { x: ((time * 12 + 100) % 1500) - 100, y: 90, s: 1 },
    { x: ((time * 8 + 700) % 1500) - 100, y: 160, s: 0.7 },
    { x: ((time * 15 + 1100) % 1500) - 100, y: 60, s: 0.55 },
  ];
  for (const c of clouds) {
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, 52 * c.s, 18 * c.s, 0, 0, Math.PI * 2);
    ctx.ellipse(c.x + 34 * c.s, c.y + 6 * c.s, 36 * c.s, 14 * c.s, 0, 0, Math.PI * 2);
    ctx.ellipse(c.x - 36 * c.s, c.y + 8 * c.s, 30 * c.s, 12 * c.s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // distant hills
  ctx.fillStyle = PALETTE.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, 660);
  for (let x = 0; x <= WORLD.width; x += 40) ctx.lineTo(x, 640 - Math.sin(x / 260) * 34 - Math.sin(x / 90) * 10);
  ctx.lineTo(WORLD.width, WORLD.height);
  ctx.lineTo(0, WORLD.height);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.hillNear;
  ctx.beginPath();
  ctx.moveTo(0, 690);
  for (let x = 0; x <= WORLD.width; x += 40) ctx.lineTo(x, 676 - Math.sin(x / 190 + 2) * 22);
  ctx.lineTo(WORLD.width, WORLD.height);
  ctx.lineTo(0, WORLD.height);
  ctx.closePath();
  ctx.fill();
  // ground: wooden platform with a grass lip
  ctx.fillStyle = PALETTE.ground;
  ctx.fillRect(0, WORLD.groundY, WORLD.width, WORLD.height - WORLD.groundY);
  ctx.fillStyle = PALETTE.groundTop;
  ctx.fillRect(0, WORLD.groundY, WORLD.width, 14);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let x = 0; x < WORLD.width; x += 64) ctx.fillRect(x, WORLD.groundY + 30, 2, 50);
}

function drawCrate(ctx, b) {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(b.angle);
  const hw = b.w / 2, hh = b.h / 2;
  ctx.fillStyle = PALETTE.wood;
  ctx.fillRect(-hw, -hh, b.w, b.h);
  ctx.strokeStyle = PALETTE.woodDark;
  ctx.lineWidth = 3;
  ctx.strokeRect(-hw + 1.5, -hh + 1.5, b.w - 3, b.h - 3);
  ctx.beginPath();
  ctx.moveTo(-hw, -hh);
  ctx.lineTo(hw, hh);
  ctx.moveTo(hw, -hh);
  ctx.lineTo(-hw, hh);
  ctx.strokeStyle = 'rgba(125, 85, 39, 0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(-hw + 4, -hh + 4, b.w - 8, 7);
  ctx.restore();
}

function drawPlank(ctx, b) {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(b.angle);
  const hw = b.w / 2, hh = b.h / 2;
  ctx.fillStyle = PALETTE.woodLight;
  roundRect(ctx, -hw, -hh, b.w, b.h, 6);
  ctx.fill();
  ctx.strokeStyle = PALETTE.woodDark;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-hw + 8, 0);
  ctx.lineTo(hw - 8, 0);
  ctx.strokeStyle = 'rgba(125, 85, 39, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

function drawBall(ctx, b) {
  // motion trail for fast balls
  if (b.trail.length > 2) {
    for (let i = 1; i < b.trail.length; i++) {
      const p = b.trail[i];
      const alpha = (i / b.trail.length) * 0.25;
      ctx.fillStyle = b.color + Math.round(alpha * 255).toString(16).padStart(2, '0');
      ctx.beginPath();
      ctx.arc(p.x, p.y, b.r * (0.4 + 0.5 * (i / b.trail.length)), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const g = ctx.createRadialGradient(b.x - b.r * 0.35, b.y - b.r * 0.4, b.r * 0.1, b.x, b.y, b.r);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.25, b.color);
  g.addColorStop(1, shade(b.color, -0.35));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // shine
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.ellipse(b.x - b.r * 0.35, b.y - b.r * 0.45, b.r * 0.28, b.r * 0.16, -0.6, 0, Math.PI * 2);
  ctx.fill();
}

function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + 255 * amount));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 0xff) + 255 * amount));
  const b = Math.max(0, Math.min(255, (n & 0xff) + 255 * amount));
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}

function drawWheel(ctx, b) {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.fillStyle = '#23232e';
  ctx.beginPath();
  ctx.arc(0, 0, b.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.metalLight;
  ctx.beginPath();
  ctx.arc(0, 0, b.r * 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2b2d42';
  ctx.beginPath();
  ctx.arc(0, 0, b.r * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(b.angle);
  ctx.strokeStyle = '#2b2d42';
  ctx.lineWidth = 4;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -b.r * 0.55);
    ctx.stroke();
    ctx.rotate(Math.PI * 2 / 3);
  }
  ctx.restore();
}

function drawBomb(ctx, b, time, fuse) {
  ctx.save();
  ctx.translate(b.x, b.y);
  const flash = fuse !== null && fuse < 0.45 ? (Math.sin(time * 40) > 0 ? 1 : 0.4) : 1;
  ctx.fillStyle = '#1d1d22';
  ctx.beginPath();
  ctx.arc(0, 0, b.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = `rgba(255, 183, 3, ${flash})`;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // fuse spark
  const sx = Math.cos(-0.7) * b.r, sy = Math.sin(-0.7) * b.r;
  ctx.strokeStyle = '#8a5a33';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -b.r * 0.4);
  ctx.lineTo(sx, sy);
  ctx.stroke();
  ctx.fillStyle = `rgba(255, ${180 + Math.floor(60 * Math.random())}, 40, ${flash})`;
  ctx.beginPath();
  ctx.arc(sx, sy, 4 + Math.random() * 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawTarget(ctx, b) {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(b.angle);
  ctx.fillStyle = PALETTE.danger;
  roundRect(ctx, -b.w / 2, -b.h / 2, b.w, b.h, 6);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawStar(ctx, b, time) {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(Math.sin(time * 2) * 0.15);
  const g = ctx.createRadialGradient(-6, -8, 2, 0, 0, 30);
  g.addColorStop(0, '#fff3b0');
  g.addColorStop(0.5, '#ffd166');
  g.addColorStop(1, '#f4a300');
  ctx.fillStyle = g;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 24 : 10;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(180, 110, 0, 0.6)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function drawStand(ctx, b) {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(b.angle);
  ctx.fillStyle = PALETTE.metal;
  roundRect(ctx, -b.w / 2, -b.h / 2, b.w, b.h, 4);
  ctx.fill();
  ctx.fillStyle = PALETTE.metalLight;
  ctx.fillRect(-b.w / 2 + 4, -b.h / 2 + 2, b.w - 8, 3);
  ctx.restore();
}

function drawPillar(ctx, b) {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(b.angle);
  ctx.fillStyle = '#9c6644';
  ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
  ctx.strokeStyle = '#6d4423';
  ctx.lineWidth = 3;
  ctx.strokeRect(-b.w / 2 + 1.5, -b.h / 2 + 1.5, b.w - 3, b.h - 3);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(-b.w / 2 + 4, -b.h / 2 + 4, 6, b.h - 8);
  ctx.restore();
}

function drawBody(ctx, b, time, bombFuse) {
  if (b.kind === 'anchor') return;
  if (b.kind === 'crate') drawCrate(ctx, b);
  else if (b.kind === 'plank') drawPlank(ctx, b);
  else if (b.kind === 'ball' || b.kind === 'wreck') drawBall(ctx, b);
  else if (b.kind === 'wheel') drawWheel(ctx, b);
  else if (b.kind === 'bomb') drawBomb(ctx, b, time, bombFuse);
  else if (b.kind === 'target') drawTarget(ctx, b);
  else if (b.kind === 'star') drawStar(ctx, b, time);
  else if (b.kind === 'stand') drawStand(ctx, b);
  else if (b.kind === 'pillar') drawPillar(ctx, b);
  else drawCrate(ctx, b);
  // pinned bodies get a small pin marker
  if (b.pinned) {
    ctx.save();
    ctx.translate(b.x, b.y - (b.shape === 'circle' ? b.r : b.h / 2) - 4);
    ctx.fillStyle = '#e63946';
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawRopes(ctx, ropes) {
  ctx.strokeStyle = PALETTE.rope;
  ctx.lineWidth = 3;
  for (const rope of ropes) {
    const { a, b } = rope;
    const cA = Math.cos(a.angle), sA = Math.sin(a.angle);
    const cB = Math.cos(b.angle), sB = Math.sin(b.angle);
    const pax = a.x + rope.ax * cA - rope.ay * sA;
    const pay = a.y + rope.ax * sA + rope.ay * cA;
    const pbx = b.x + rope.bx * cB - rope.by * sB;
    const pby = b.y + rope.bx * sB + rope.by * cB;
    ctx.beginPath();
    ctx.moveTo(pax, pay);
    // a little sag in the middle
    ctx.quadraticCurveTo((pax + pbx) / 2, (pay + pby) / 2 + 14, pbx, pby);
    ctx.stroke();
  }
}

function drawBasket(ctx, basket, time) {
  ctx.save();
  ctx.translate(basket.x, basket.y);
  ctx.fillStyle = '#7d5527';
  ctx.fillRect(-basket.w / 2, -6, 8, basket.h);
  ctx.fillRect(basket.w / 2 - 8, -6, 8, basket.h);
  ctx.fillRect(-basket.w / 2, basket.h - 12, basket.w, 12);
  ctx.strokeStyle = '#5d3d1c';
  ctx.lineWidth = 2;
  ctx.strokeRect(-basket.w / 2, -6, basket.w, basket.h);
  // a soft glow so the goal reads at a glance
  const pulse = 0.5 + Math.sin(time * 3) * 0.2;
  ctx.fillStyle = `rgba(255, 209, 102, ${0.25 + pulse * 0.2})`;
  ctx.beginPath();
  ctx.ellipse(0, -14, 34, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawEffects(ctx, fx) {
  for (const p of fx.particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    if (p.shape === 'confetti' || p.shape === 'chip') {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
      ctx.restore();
    } else if (p.shape === 'spark') {
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  for (const r of fx.rings) {
    ctx.globalAlpha = r.life / r.maxLife;
    ctx.strokeStyle = r.color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  for (const t of fx.texts) {
    ctx.globalAlpha = Math.min(1, t.life / t.maxLife * 1.5);
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    // keep the text on screen: centred text is ~380 wide at this size
    const drawX = Math.max(200, Math.min(1080, t.x));
    ctx.fillStyle = t.color;
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 4;
    ctx.strokeText(t.text, drawX, t.y);
    ctx.fillText(t.text, drawX, t.y);
  }
  ctx.globalAlpha = 1;
}

export function renderGame(ctx, game) {
  const { world, fx } = game;
  ctx.save();
  ctx.translate(fx.shakeX, fx.shakeY);
  drawSky(ctx, game.time);
  // the tower challenge's red line
  if (!game.challenges.tower.done) {
    ctx.save();
    ctx.strokeStyle = 'rgba(230, 57, 70, 0.85)';
    ctx.lineWidth = 3;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.moveTo(60, 220);
    ctx.lineTo(WORLD.width - 60, 220);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(230, 57, 70, 0.9)';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('TOWER LINE — stack above this!', 980, 208);
    ctx.restore();
  }
  drawBasket(ctx, game.basket, game.time);
  drawRopes(ctx, world.ropes);
  // sleeping bodies first (they sit at the back of the draw order by depth is overkill;
  // draw order is simply insertion order, which reads fine)
  const bombTimers = new Map(game.bombs.map((b) => [b.body.id, b.timer]));
  for (const b of world.bodies) drawBody(ctx, b, game.time, bombTimers.get(b.id) ?? null);
  // bomb fuse countdown rings
  for (const bomb of game.bombs) {
    const frac = bomb.timer / 1.25;
    ctx.strokeStyle = 'rgba(255, 183, 3, 0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(bomb.body.x, bomb.body.y, 30, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
    ctx.stroke();
  }
  drawEffects(ctx, fx);
  // mouse drag line
  if (game.mouse.spring && game.mouse.spring.body) {
    const b = game.mouse.spring.body;
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(game.mouse.x, game.mouse.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // plank aim preview
  if (game.mouse.plankStart && game.tool === 'plank') {
    const dx = game.mouse.x - game.mouse.plankStart.x;
    const dy = game.mouse.y - game.mouse.plankStart.y;
    const angle = Math.atan2(dy, dx);
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.translate(game.mouse.plankStart.x, game.mouse.plankStart.y);
    ctx.rotate(angle);
    ctx.fillStyle = PALETTE.woodLight;
    roundRect(ctx, -65, -8, 130, 16, 6);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
  // explosion flash over everything
  if (fx.flash > 0.01) {
    ctx.fillStyle = `rgba(255, 240, 200, ${fx.flash * 0.5})`;
    ctx.fillRect(0, 0, WORLD.width, WORLD.height);
  }
}
