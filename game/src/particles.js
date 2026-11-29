// Tumbleworks — particles, screen shake and floating score text. One clear job: the
// juice. Every effect is spawned by the world or the input, and drawn by render.js.

export function createEffects() {
  return {
    particles: [],
    rings: [],
    texts: [],
    shake: 0,
    shakeX: 0,
    shakeY: 0,
    flash: 0,
  };
}

export function spawnDust(fx, x, y, n, color) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 40 + Math.random() * 160;
    fx.particles.push({
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 60,
      life: 0.35 + Math.random() * 0.4,
      maxLife: 0.75,
      size: 2 + Math.random() * 4,
      color: color ?? '#cbb59a',
      gravity: 300,
      shape: 'dot',
    });
  }
}

export function spawnSparks(fx, x, y, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 200 + Math.random() * 500;
    fx.particles.push({
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      life: 0.25 + Math.random() * 0.35,
      maxLife: 0.6,
      size: 2 + Math.random() * 3,
      color: ['#ffd166', '#ff9f1c', '#fff3b0', '#ff6b35'][Math.floor(Math.random() * 4)],
      gravity: 500,
      shape: 'spark',
    });
  }
}

export function spawnConfetti(fx, x, y, n) {
  const colors = ['#ef476f', '#ffd166', '#06d6a0', '#118ab2', '#9b5de5', '#f15bb5'];
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
    const sp = 250 + Math.random() * 420;
    fx.particles.push({
      x: x + (Math.random() - 0.5) * 60,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      life: 0.9 + Math.random() * 0.9,
      maxLife: 1.8,
      size: 4 + Math.random() * 5,
      color: colors[Math.floor(Math.random() * colors.length)],
      gravity: 520,
      shape: 'confetti',
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 12,
    });
  }
}

export function spawnDebris(fx, x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 120 + Math.random() * 380;
    fx.particles.push({
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 120,
      life: 0.5 + Math.random() * 0.5,
      maxLife: 1,
      size: 3 + Math.random() * 6,
      color,
      gravity: 900,
      shape: 'chip',
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 14,
    });
  }
}

export function spawnRing(fx, x, y, color) {
  fx.rings.push({ x, y, r: 8, maxR: 90, life: 0.35, maxLife: 0.35, color: color ?? '#ffffff' });
}

export function spawnFloatText(fx, x, y, text, color) {
  fx.texts.push({ x, y, text, color: color ?? '#ffffff', life: 1.1, maxLife: 1.1 });
}

export function addShake(fx, amount) {
  fx.shake = Math.min(22, fx.shake + amount);
}

export function updateEffects(fx, dt) {
  for (const p of fx.particles) {
    p.life -= dt;
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.shape === 'confetti' || p.shape === 'chip') p.rot += p.vr * dt;
    if (p.y > 716) { p.y = 716; p.vy *= -0.4; p.vx *= 0.7; }
  }
  fx.particles = fx.particles.filter((p) => p.life > 0);
  for (const r of fx.rings) { r.life -= dt; r.r = r.maxR * (1 - r.life / r.maxLife); }
  fx.rings = fx.rings.filter((r) => r.life > 0);
  for (const t of fx.texts) { t.life -= dt; t.y -= 34 * dt; }
  fx.texts = fx.texts.filter((t) => t.life > 0);
  fx.shake *= Math.pow(0.001, dt);
  if (fx.shake < 0.15) fx.shake = 0;
  fx.shakeX = (Math.random() - 0.5) * fx.shake * 2;
  fx.shakeY = (Math.random() - 0.5) * fx.shake * 2;
  fx.flash *= Math.pow(0.01, dt);
}
