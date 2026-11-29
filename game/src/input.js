// Tumbleworks — mouse and keyboard input. One clear job: turn pointer and key
// events into tool actions on the world. Grab, spawn, plank aim, rope, pin, erase.

import { WORLD, TOOLS } from './config.js';
import { spawnBall, spawnCrate, spawnPlank, spawnWheel, spawnBomb } from './world.js';
import { addRope, removeBody, wakeBody } from './physics.js';
import { spawnDust, spawnFloatText } from './particles.js';
import { playPop, playClick, unlockAudio } from './audio.js';

export function selectTool(game, toolId) {
  if (!TOOLS.some((t) => t.id === toolId)) return;
  game.tool = toolId;
  game.mouse.ropeFrom = null;
  game.mouse.plankStart = null;
  playClick(game.audio);
}

function bodyAt(game, x, y) {
  const bodies = game.world.bodies;
  for (let i = bodies.length - 1; i >= 0; i--) {
    const b = bodies[i];
    if (b.kind === 'anchor' || b.static) continue;
    if (b.shape === 'circle') {
      if (Math.hypot(x - b.x, y - b.y) <= b.r + 4) return b;
    } else {
      const c = Math.cos(-b.angle), s = Math.sin(-b.angle);
      const lx = (x - b.x) * c - (y - b.y) * s;
      const ly = (x - b.x) * s + (y - b.y) * c;
      if (Math.abs(lx) <= b.w / 2 + 4 && Math.abs(ly) <= b.h / 2 + 4) return b;
    }
  }
  return null;
}

function localPoint(b, x, y) {
  const c = Math.cos(-b.angle), s = Math.sin(-b.angle);
  return {
    x: (x - b.x) * c - (y - b.y) * s,
    y: (x - b.x) * s + (y - b.y) * c,
  };
}

function togglePin(game, b) {
  if (b.pinned) {
    b.pinned = false;
    b.invMass = b._savedInvMass;
    b.invInertia = b._savedInvInertia;
    delete b._savedInvMass;
    delete b._savedInvInertia;
    wakeBody(b);
    spawnFloatText(game.fx, b.x, b.y - 40, 'unpinned', '#ffffff');
  } else {
    b._savedInvMass = b.invMass;
    b._savedInvInertia = b.invInertia;
    b.invMass = 0;
    b.invInertia = 0;
    b.vx = 0; b.vy = 0; b.av = 0;
    b.pinned = true;
    spawnFloatText(game.fx, b.x, b.y - 40, 'pinned!', '#ffb703');
  }
  playClick(game.audio);
}

function pointerPos(canvas, e) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = WORLD.width / rect.width;
  const scaleY = WORLD.height / rect.height;
  return {
    x: (e.clientX - rect.left) * scaleX,
    y: (e.clientY - rect.top) * scaleY,
  };
}

export function attachInput(canvas, game) {
  const clampSpawn = (p) => ({
    x: Math.max(30, Math.min(WORLD.width - 30, p.x)),
    y: Math.max(40, Math.min(WORLD.groundY - 30, p.y)),
  });

  canvas.addEventListener('pointerdown', (e) => {
    unlockAudio(game.audio);
    const p = pointerPos(canvas, e);
    game.mouse.x = p.x;
    game.mouse.y = p.y;
    game.mouse.down = true;
    const s = clampSpawn(p);
    if (game.tool === 'grab') {
      const b = bodyAt(game, p.x, p.y);
      if (b) {
        wakeBody(b);
        game.mouse.spring = { body: b, x: p.x, y: p.y };
      }
    } else if (game.tool === 'ball') {
      spawnBall(game, s.x, s.y);
      playPop(game.audio);
    } else if (game.tool === 'crate') {
      spawnCrate(game, s.x, s.y);
      playPop(game.audio);
    } else if (game.tool === 'wheel') {
      spawnWheel(game, s.x, s.y);
      playPop(game.audio);
    } else if (game.tool === 'bomb') {
      spawnBomb(game, s.x, s.y);
      playPop(game.audio);
    } else if (game.tool === 'plank') {
      game.mouse.plankStart = { x: s.x, y: s.y };
    } else if (game.tool === 'rope') {
      const b = bodyAt(game, p.x, p.y);
      if (!b) { game.mouse.ropeFrom = null; return; }
      const lp = localPoint(b, p.x, p.y);
      if (!game.mouse.ropeFrom) {
        game.mouse.ropeFrom = { body: b, x: lp.x, y: lp.y };
        spawnFloatText(game.fx, p.x, p.y - 20, 'rope: pick another part', '#e8d9a8');
      } else {
        const from = game.mouse.ropeFrom;
        if (from.body !== b) {
          addRope(game.world, from.body, b, from.x, from.y, lp.x, lp.y);
          playClick(game.audio);
          spawnFloatText(game.fx, p.x, p.y - 20, 'tied!', '#e8d9a8');
        }
        game.mouse.ropeFrom = null;
      }
    } else if (game.tool === 'pin') {
      const b = bodyAt(game, p.x, p.y);
      if (b) togglePin(game, b);
    } else if (game.tool === 'erase') {
      const b = bodyAt(game, p.x, p.y);
      if (b) {
        spawnDust(game.fx, b.x, b.y, 12, b.color);
        removeBody(game.world, b);
        playPop(game.audio);
      }
    }
    e.preventDefault();
  });

  canvas.addEventListener('pointermove', (e) => {
    const p = pointerPos(canvas, e);
    game.mouse.x = p.x;
    game.mouse.y = p.y;
    if (game.mouse.spring) {
      game.mouse.spring.x = p.x;
      game.mouse.spring.y = p.y;
    }
  });

  const release = () => {
    if (game.tool === 'plank' && game.mouse.plankStart) {
      const start = game.mouse.plankStart;
      const dx = game.mouse.x - start.x;
      const dy = game.mouse.y - start.y;
      const angle = Math.hypot(dx, dy) > 24 ? Math.atan2(dy, dx) : 0;
      spawnPlank(game, start.x, start.y, angle);
      playPop(game.audio);
      game.mouse.plankStart = null;
    }
    game.mouse.spring = null;
    game.mouse.down = false;
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('pointerleave', release);

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const tool = TOOLS.find((t) => t.key === e.key);
    if (tool) { selectTool(game, tool.id); return; }
    if (e.key === 'g' || e.key === 'G') {
      game.world.gravityFlipped = !game.world.gravityFlipped;
      game.message = game.world.gravityFlipped ? 'Gravity flipped — everything floats up!' : 'Gravity back to normal.';
      game.messageTimer = 2;
    }
  });
}
