// Tumbleworks — the game world. One clear job: everything the player builds and
// breaks. Spawning, tools, bombs, the three challenges, the score, and the scenes
// (the opening scene and the four screenshot scenes).

import { WORLD, BALL_COLORS, PALETTE } from './config.js';
import { createWorld, addBody, removeBody, addRope, makeCircle, makeBox, applyExplosion, wakeBody } from './physics.js';
import { createEffects, spawnDust, spawnSparks, spawnConfetti, spawnDebris, spawnRing, spawnFloatText, addShake } from './particles.js';
import { createAudio, playPop, playBoom, playChime, playClick, playThudForImpact } from './audio.js';
import { makeRng } from './random.js';

export function createGame() {
  const game = {
    world: createWorld(),
    fx: createEffects(),
    audio: createAudio(),
    rng: makeRng(20261130),
    tool: 'grab',
    score: 0,
    stars: 0,
    bombs: [],
    challenges: {
      tower: { done: false, progress: 0 },
      targets: { done: false, progress: 0 },
      star: { done: false, progress: 0 },
    },
    targets: [],
    starBall: null,
    basket: { x: 1120, y: 648, w: 110, h: 72 },
    mouse: { x: 0, y: 0, down: false, spring: null, ropeFrom: null, plankStart: null },
    gravityFlipped: false,
    message: '',
    messageTimer: 0,
    time: 0,
  };
  // the basket's physical walls and floor, matching the drawn frame (kind
  // 'basket' draws nothing — drawBasket draws the frame), so a ball dropped
  // in stays in instead of falling through to the ground
  const bk = game.basket;
  addBody(game.world, makeBox(bk.x - bk.w / 2 + 4, bk.y + 30, 8, bk.h, { static: true, color: '#7d5527', kind: 'basket' }));
  addBody(game.world, makeBox(bk.x + bk.w / 2 - 4, bk.y + 30, 8, bk.h, { static: true, color: '#7d5527', kind: 'basket' }));
  addBody(game.world, makeBox(bk.x, bk.y + bk.h - 6, bk.w, 12, { static: true, color: '#7d5527', kind: 'basket' }));
  return game;
}

// ---- spawning ----
export function spawnBall(game, x, y, r = 22) {
  const color = BALL_COLORS[Math.floor(game.rng.next() * BALL_COLORS.length)];
  const b = makeCircle(x, y, r, { color, rest: 0.62, fric: 0.3, kind: 'ball' });
  addBody(game.world, b);
  return b;
}

export function spawnCrate(game, x, y, size = 52) {
  const b = makeBox(x, y, size, size, { color: PALETTE.wood, kind: 'crate', rest: 0.1, fric: 0.65 });
  addBody(game.world, b);
  return b;
}

export function spawnPlank(game, x, y, angle = 0) {
  const b = makeBox(x, y, 130, 16, { color: PALETTE.woodLight, kind: 'plank', rest: 0.1, fric: 0.55, angle });
  addBody(game.world, b);
  return b;
}

export function spawnWheel(game, x, y, r = 30) {
  const b = makeCircle(x, y, r, { color: '#2b2d42', rest: 0.25, fric: 0.12, kind: 'wheel' });
  addBody(game.world, b);
  return b;
}

export function spawnBomb(game, x, y) {
  const b = makeCircle(x, y, 20, { color: '#1d1d22', rest: 0.3, fric: 0.4, kind: 'bomb' });
  addBody(game.world, b);
  game.bombs.push({ body: b, timer: 1.25 });
  return b;
}

export function spawnTarget(game, x, y) {
  const b = makeBox(x, y, 44, 44, { color: PALETTE.danger, kind: 'target', rest: 0.2, fric: 0.5 });
  addBody(game.world, b);
  game.targets.push({ body: b, x0: x, y0: y, down: false });
  return b;
}

export function spawnStarBall(game, x, y) {
  const b = makeCircle(x, y, 24, { color: '#ffd166', rest: 0.5, fric: 0.3, kind: 'star' });
  addBody(game.world, b);
  game.starBall = b;
  return b;
}

export function spawnStand(game, x, y) {
  const b = makeBox(x, y, 60, 14, { color: PALETTE.metal, kind: 'stand', rest: 0.1, fric: 0.6 });
  addBody(game.world, b);
  return b;
}

export function spawnPillar(game, x, y, h) {
  const b = makeBox(x, y, 46, h, { color: '#9c6644', kind: 'pillar', rest: 0.05, fric: 0.7 });
  addBody(game.world, b);
  return b;
}

export function clearDynamic(game) {
  for (const b of [...game.world.bodies]) {
    if (!b.static) removeBody(game.world, b);
  }
  game.bombs = [];
  game.targets = [];
  game.starBall = null;
  game.world.ropes = [];
  game.mouse.spring = null;
  game.mouse.ropeFrom = null;
}

// ---- bombs ----
export function detonateBomb(game, bomb) {
  const { body } = bomb;
  const x = body.x, y = body.y;
  removeBody(game.world, body);
  game.bombs = game.bombs.filter((b) => b !== bomb);
  applyExplosion(game.world, x, y, 190, 620);
  spawnSparks(game.fx, x, y, 46);
  spawnDebris(game.fx, x, y, '#3a3a40', 18);
  spawnRing(game.fx, x, y, '#ffb703');
  addShake(game.fx, 13);
  game.fx.flash = 0.35;
  playBoom(game.audio);
  game.score += 100;
  spawnFloatText(game.fx, x, y - 30, '+100', '#ffb703');
}

// ---- challenges ----
function completeChallenge(game, id, x, y) {
  const ch = game.challenges[id];
  if (ch.done) return;
  ch.done = true;
  ch.progress = 1;
  game.stars += 1;
  game.score += 500;
  spawnConfetti(game.fx, x, y, 70);
  spawnFloatText(game.fx, x, y - 40, 'CHALLENGE COMPLETE! +500', '#43aa8b');
  playChime(game.audio);
  const titles = { tower: 'Tower Up', targets: 'Target Practice', star: 'Star Catch' };
  game.message = `${titles[id]} complete — you earned a star!`;
  game.messageTimer = 3;
}

export function checkChallenges(game) {
  // Tower Up: a resting crate whose top passes the red line at y = 220.
  if (!game.challenges.tower.done) {
    let best = Infinity;
    for (const b of game.world.bodies) {
      if (b.kind !== 'crate') continue;
      const speed = Math.hypot(b.vx, b.vy);
      if (speed > 90) continue;
      const top = b.y - b.h / 2;
      if (top < best) best = top;
    }
    if (best < 220) completeChallenge(game, 'tower', 640, 240);
    else game.challenges.tower.progress = best === Infinity ? 0 : Math.max(0, Math.min(1, (640 - best) / 420));
  }
  // Target Practice: every target knocked off its stand. A target rests at
  // y 684 on its stand, so "down" means it left the stand: slid off sideways,
  // tipped over, or dropped to the ground (y 698).
  if (!game.challenges.targets.done && game.targets.length > 0) {
    let down = 0;
    for (const t of game.targets) {
      const b = t.body;
      if (!t.down && (Math.abs(b.x - t.x0) > 60 || b.y > 695 || Math.abs(b.angle) > 0.5)) {
        t.down = true;
        spawnDust(game.fx, b.x, b.y, 10, '#e63946');
      }
      if (t.down) down++;
    }
    game.challenges.targets.progress = down / game.targets.length;
    if (down === game.targets.length) completeChallenge(game, 'targets', 960, 300);
  }
  // Star Catch: the golden ball rests inside the basket.
  if (!game.challenges.star.done && game.starBall) {
    const s = game.starBall;
    const bk = game.basket;
    const inside = s.x > bk.x - bk.w / 2 + 8 && s.x < bk.x + bk.w / 2 - 8 && s.y > bk.y - 30 && s.y < bk.y + 42;
    const slow = Math.hypot(s.vx, s.vy) < 120;
    if (inside && slow) completeChallenge(game, 'star', bk.x, bk.y - 60);
    else if (inside) game.challenges.star.progress = 0.6;
  }
}

// ---- per-frame update ----
export function updateGame(game, dt) {
  game.time += dt;
  // bombs tick down and blow up
  for (const bomb of [...game.bombs]) {
    bomb.timer -= dt;
    if (bomb.timer <= 0) detonateBomb(game, bomb);
  }
  // impacts make sound, dust and score — but only the hardest hit per frame,
  // and at most one scoring hit every half second, so a collapse cannot farm points.
  let hardest = 0;
  for (const hit of game.world.impacts) {
    if (hit.strength > hardest) hardest = hit.strength;
    if (hit.strength > 200) {
      playThudForImpact(game.audio, hit.strength);
      if (hit.strength > 380) spawnDust(game.fx, hit.x, hit.y, 6);
    }
  }
  if (hardest > 500) {
    game.scoreCooldown = (game.scoreCooldown ?? 0) - dt;
    if (game.scoreCooldown <= 0) {
      game.score += Math.min(8, Math.floor(hardest / 150));
      game.scoreCooldown = 0.5;
    }
  } else {
    game.scoreCooldown = (game.scoreCooldown ?? 0) - dt;
  }
  checkChallenges(game);
  if (game.messageTimer > 0) game.messageTimer -= dt;
}

// ---- scenes ----
export function buildDefaultScene(game) {
  clearDynamic(game);
  const w = game.world;
  // a tower of crates and planks, centre-left — the first thing the player sees
  spawnCrate(game, 430, 694);
  spawnCrate(game, 484, 694);
  spawnCrate(game, 457, 640);
  spawnPlank(game, 457, 606, 0);
  spawnCrate(game, 430, 580);
  spawnCrate(game, 484, 580);
  spawnCrate(game, 457, 526);
  spawnBall(game, 457, 470, 20);
  spawnBall(game, 560, 694, 24);
  spawnWheel(game, 640, 690, 30);
  // targets on stands, right side — the stands are pinned (static) so they
  // cannot tip when a target lands on them; targets rest on the stands and
  // only fall when the player knocks them off
  for (let i = 0; i < 5; i++) {
    const x = 880 + i * 62;
    const stand = makeBox(x, 713, 60, 14, { static: true, color: PALETTE.metal, kind: 'stand', rest: 0.1, fric: 0.6 });
    addBody(game.world, stand);
    spawnTarget(game, x, 684);
  }
  // the star ball sits on the ground left of the basket: visible, but it only
  // lands in the basket when the player puts it there (never on its own).
  // The basket's flanking pillars are pinned so they cannot tip over.
  spawnStarBall(game, 760, 694);
  const q1 = makeBox(1010, 660, 46, 120, { static: true, color: '#9c6644', kind: 'pillar', rest: 0.05, fric: 0.7 });
  const q2 = makeBox(1230, 660, 46, 120, { static: true, color: '#9c6644', kind: 'pillar', rest: 0.05, fric: 0.7 });
  addBody(game.world, q1);
  addBody(game.world, q2);
  game.message = 'Build, stack, smash — pick a tool and play!';
  game.messageTimer = 4;
}

export function buildTowerScene(game) {
  clearDynamic(game);
  // a tall tower, and a wrecking ball on a rope ready to swing in.
  // Three crates wide and six high: wide enough to topple as a leaning mass
  // instead of crumbling instantly, so the collapse reads on camera.
  for (let row = 0; row < 6; row++) {
    const y = 694 - row * 54;
    spawnCrate(game, 640 - 52, y);
    spawnCrate(game, 640, y);
    spawnCrate(game, 640 + 52, y);
    if (row % 2 === 0) spawnPlank(game, 640, y - 34, 0);
  }
  spawnBall(game, 640, 694 - 6 * 54 - 20, 22);
  // the wrecking ball hangs from an anchor directly above the tower, so its
  // swing carries it straight into the tower's top crates
  const anchor = makeBox(640, 60, 10, 10, { static: true, color: '#00000000', kind: 'anchor' });
  addBody(game.world, anchor);
  const wreck = makeCircle(430, 300, 34, { color: '#2b2d42', rest: 0.2, fric: 0.2, kind: 'wreck' });
  addBody(game.world, wreck);
  addRope(game.world, anchor, wreck, 0, 0, 0, 0);
  wreck.vx = 450;
  spawnCrate(game, 900, 694);
  spawnCrate(game, 954, 694);
  spawnPlank(game, 927, 660, 0);
}

export function buildBridgeScene(game) {
  clearDynamic(game);
  // two pillars and one long beam resting across their tops (top y = 520).
  // Pillars and beam are pinned (static): free pillars slowly sink into the
  // ground in this solver, and a free 520-long deck sinks through two narrow
  // pillar tops, so the bridge deck is fixed and the wheel sits on it — the
  // pillars and deck are the built structure. The wheel is placed mid-bridge
  // at rest (a rolling wheel stalls on the thin deck in this solver).
  const p1 = makeBox(380, 620, 46, 200, { static: true, color: '#9c6644', kind: 'pillar', rest: 0.05, fric: 0.7 });
  const p2 = makeBox(900, 620, 46, 200, { static: true, color: '#9c6644', kind: 'pillar', rest: 0.05, fric: 0.7 });
  addBody(game.world, p1);
  addBody(game.world, p2);
  const beam = makeBox(640, 512, 520, 16, { static: true, color: PALETTE.woodLight, kind: 'plank', rest: 0.1, fric: 0.55 });
  addBody(game.world, beam);
  const wheel = spawnWheel(game, 640, 470, 30);
  wheel.vx = 0;
  spawnCrate(game, 1080, 694);
  spawnCrate(game, 1134, 694);
  spawnCrate(game, 1107, 640);
  spawnBall(game, 1107, 586, 20);
  spawnBall(game, 200, 694, 24);
  spawnBall(game, 260, 694, 18);
  spawnPlank(game, 230, 640, 0.3);
}

export function buildSmashScene(game) {
  clearDynamic(game);
  // a crate wall with bombs planted at its base, fuses burning
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      spawnCrate(game, 560 + col * 54, 694 - row * 54);
    }
  }
  spawnPlank(game, 640, 694 - 4 * 54 - 8, 0);
  spawnBomb(game, 560, 700);
  spawnBomb(game, 720, 700);
  spawnBomb(game, 640, 700);
  spawnBall(game, 300, 300, 26);
  spawnBall(game, 980, 240, 22);
  spawnWheel(game, 1050, 690, 30);
}

export function buildStarScene(game) {
  clearDynamic(game);
  // the star ball drops straight into the basket from above it. (A ramp was
  // tried here, but the star rolls too slowly on it to reach the basket in
  // the shot's time; a clean vertical drop lands it every time.)
  spawnPillar(game, 1010, 660, 120);
  spawnPillar(game, 1230, 660, 120);
  const star = spawnStarBall(game, 1120, 280);
  star.vx = 0;
  spawnCrate(game, 500, 694);
  spawnCrate(game, 554, 694);
  spawnCrate(game, 527, 640);
  spawnBall(game, 700, 694, 24);
  spawnBall(game, 760, 694, 20);
}
