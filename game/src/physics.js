// Tumbleworks — 2D rigid-body physics engine. One clear job: make circles and boxes
// fall, stack, roll, collide and rest believably. No dependencies, fixed timestep,
// sequential impulses with friction, restitution, sleeping and rope constraints.

import { WORLD } from './config.js';

let nextBodyId = 1;

// ---- vectors (tiny helpers, plain objects, no allocation in hot paths where it matters) ----
export function dot(ax, ay, bx, by) { return ax * bx + ay * by; }

// ---- bodies ----
export function makeCircle(x, y, r, opts = {}) {
  const density = opts.density ?? 1;
  const mass = Math.PI * r * r * density * 0.001;
  return {
    id: nextBodyId++,
    shape: 'circle',
    x, y, angle: 0, vx: 0, vy: 0, av: 0,
    r,
    mass,
    invMass: opts.static ? 0 : 1 / mass,
    inertia: 0.5 * mass * r * r,
    invInertia: opts.static ? 0 : 1 / (0.5 * mass * r * r),
    rest: opts.rest ?? 0.45,
    fric: opts.fric ?? 0.35,
    color: opts.color ?? '#ef476f',
    kind: opts.kind ?? 'ball',
    label: opts.label ?? '',
    pinned: false,
    sleeping: false,
    sleepTimer: 0,
    static: !!opts.static,
    trail: [],
  };
}

export function makeBox(x, y, w, h, opts = {}) {
  const density = opts.density ?? 1;
  const mass = w * h * density * 0.001;
  return {
    id: nextBodyId++,
    shape: 'box',
    x, y, angle: opts.angle ?? 0, vx: 0, vy: 0, av: 0,
    w, h,
    mass,
    invMass: opts.static ? 0 : 1 / mass,
    inertia: (mass * (w * w + h * h)) / 12,
    invInertia: opts.static ? 0 : 12 / (mass * (w * w + h * h)),
    rest: opts.rest ?? 0.15,
    fric: opts.fric ?? 0.6,
    color: opts.color ?? '#b07a3f',
    kind: opts.kind ?? 'crate',
    label: opts.label ?? '',
    pinned: false,
    sleeping: false,
    sleepTimer: 0,
    static: !!opts.static,
    trail: [],
  };
}

function boxVertices(b) {
  const c = Math.cos(b.angle), s = Math.sin(b.angle);
  const hw = b.w / 2, hh = b.h / 2;
  return [
    { x: b.x + (-hw * c - -hh * s), y: b.y + (-hw * s + -hh * c) },
    { x: b.x + (hw * c - -hh * s), y: b.y + (hw * s + -hh * c) },
    { x: b.x + (hw * c - hh * s), y: b.y + (hw * s + hh * c) },
    { x: b.x + (-hw * c - hh * s), y: b.y + (-hw * s + hh * c) },
  ];
}

function boxAxes(b) {
  const c = Math.cos(b.angle), s = Math.sin(b.angle);
  return [{ x: c, y: s }, { x: -s, y: c }];
}

function projectBox(verts, ax, ay) {
  let min = Infinity, max = -Infinity;
  for (const v of verts) {
    const p = v.x * ax + v.y * ay;
    if (p < min) min = p;
    if (p > max) max = p;
  }
  return { min, max };
}

function pointInBox(px, py, verts) {
  // convex quad: point is inside when it is on the same side of every edge.
  let sign = 0;
  for (let i = 0; i < 4; i++) {
    const a = verts[i], b = verts[(i + 1) % 4];
    const cross = (b.x - a.x) * (py - a.y) - (b.y - a.y) * (px - a.x);
    if (cross !== 0) {
      const s = cross > 0 ? 1 : -1;
      if (sign === 0) sign = s;
      else if (s !== sign) return false;
    }
  }
  return true;
}

// ---- the world ----
export function createWorld() {
  return {
    bodies: [],
    ropes: [],
    gravity: WORLD.gravity,
    gravityFlipped: false,
    time: 0,
    impacts: [], // {x, y, strength} filled each step for sound/particles
  };
}

export function addBody(world, body) {
  if (world.bodies.length >= WORLD.maxBodies) return null;
  world.bodies.push(body);
  return body;
}

export function removeBody(world, body) {
  const i = world.bodies.indexOf(body);
  if (i >= 0) world.bodies.splice(i, 1);
  world.ropes = world.ropes.filter((r) => r.a !== body && r.b !== body);
}

export function addRope(world, a, b, ax, ay, bx, by) {
  const rope = { a, b, ax, ay, bx, by, rest: Math.hypot(b.x + bx - (a.x + ax), b.y + by - (a.y + ay)) };
  world.ropes.push(rope);
  return rope;
}

export function applyExplosion(world, x, y, radius, power) {
  for (const b of world.bodies) {
    if (b.static || b.pinned) continue;
    const dx = b.x - x, dy = b.y - y;
    const d = Math.hypot(dx, dy) || 1;
    if (d > radius + Math.max(b.r ?? b.w / 2, 10)) continue;
    const fall = 1 - d / (radius + 40);
    const f = power * fall;
    b.vx += (dx / d) * f;
    b.vy += (dy / d) * f - f * 0.35;
    b.av += (Math.random() - 0.5) * 6 * fall;
    wakeBody(b);
  }
}

export function wakeBody(b) {
  b.sleeping = false;
  b.sleepTimer = 0;
}

function applyImpulseAt(b, ix, iy, px, py) {
  if (b.invMass === 0) return;
  b.vx += ix * b.invMass;
  b.vy += iy * b.invMass;
  const rx = px - b.x, ry = py - b.y;
  b.av += b.invInertia * (rx * iy - ry * ix);
}

function velocityAt(b, px, py) {
  const rx = px - b.x, ry = py - b.y;
  return { x: b.vx - b.av * ry, y: b.vy + b.av * rx };
}

// ---- collision detection: returns contacts {ax, ay, nx, ny, pen, a, b} ----
function collideCircleCircle(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const d2 = dx * dx + dy * dy;
  const r = a.r + b.r;
  if (d2 >= r * r || d2 === 0) return null;
  const d = Math.sqrt(d2);
  return { ax: a.x + (dx / d) * a.r, ay: a.y + (dy / d) * a.r, nx: dx / d, ny: dy / d, pen: r - d, a, b };
}

function collideCircleBox(circle, box) {
  const verts = boxVertices(box);
  const c = Math.cos(-box.angle), s = Math.sin(-box.angle);
  // circle centre in the box's local frame
  const lx = (circle.x - box.x) * c - (circle.y - box.y) * s;
  const ly = (circle.x - box.x) * s + (circle.y - box.y) * c;
  const hw = box.w / 2, hh = box.h / 2;
  const cx = Math.max(-hw, Math.min(hw, lx));
  const cy = Math.max(-hh, Math.min(hh, ly));
  const dx = lx - cx, dy = ly - cy;
  const d2 = dx * dx + dy * dy;
  if (d2 > circle.r * circle.r) return null;
  // closest point back to world frame
  const wc = Math.cos(box.angle), ws = Math.sin(box.angle);
  const wx = box.x + cx * wc - cy * ws;
  const wy = box.y + cx * ws + cy * wc;
  let nx, ny, pen;
  if (d2 === 0) {
    // centre inside the box: push out along the smallest penetration axis
    const px = hw - Math.abs(lx), py = hh - Math.abs(ly);
    if (px < py) { nx = lx >= 0 ? wc : -wc; ny = lx >= 0 ? ws : -ws; pen = px + circle.r; }
    else { nx = ly >= 0 ? -ws : ws; ny = ly >= 0 ? wc : -wc; pen = py + circle.r; }
  } else {
    const d = Math.sqrt(d2);
    nx = (circle.x - wx) / d;
    ny = (circle.y - wy) / d;
    pen = circle.r - d;
  }
  return { ax: wx, ay: wy, nx, ny, pen, a: circle, b: box };
}

function collideBoxBox(a, b) {
  const va = boxVertices(a), vb = boxVertices(b);
  const axes = [...boxAxes(a), ...boxAxes(b)];
  let minOverlap = Infinity, minAxis = null;
  for (const ax of axes) {
    const pa = projectBox(va, ax.x, ax.y);
    const pb = projectBox(vb, ax.x, ax.y);
    const overlap = Math.min(pa.max, pb.max) - Math.max(pa.min, pb.min);
    if (overlap <= 0) return null;
    if (overlap < minOverlap) { minOverlap = overlap; minAxis = ax; }
  }
  // normal must point from a to b
  const dx = b.x - a.x, dy = b.y - a.y;
  if (dx * minAxis.x + dy * minAxis.y < 0) { minAxis = { x: -minAxis.x, y: -minAxis.y }; }
  // contact points: vertices of one box inside the other
  const points = [];
  for (const v of va) if (pointInBox(v.x, v.y, vb)) points.push(v);
  for (const v of vb) if (pointInBox(v.x, v.y, va)) points.push(v);
  if (points.length === 0) {
    // edge-edge: use the midpoint between the two centres, pushed along the normal
    points.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  }
  // keep at most two contacts, the deepest-spread pair
  const contacts = points.slice(0, 2).map((p) => ({
    ax: p.x, ay: p.y, nx: minAxis.x, ny: minAxis.y, pen: minOverlap, a, b,
  }));
  return contacts;
}

function collide(a, b) {
  if (a.shape === 'circle' && b.shape === 'circle') {
    const c = collideCircleCircle(a, b);
    return c ? [c] : [];
  }
  if (a.shape === 'circle' && b.shape === 'box') {
    const c = collideCircleBox(a, b);
    return c ? [c] : [];
  }
  if (a.shape === 'box' && b.shape === 'circle') {
    const c = collideCircleBox(b, a);
    return c ? [{ ...c, nx: -c.nx, ny: -c.ny, a, b }] : [];
  }
  return collideBoxBox(a, b) ?? [];
}

// ---- solver ----
function solveContact(c, restitutionOn) {
  const { a, b } = c;
  const va = velocityAt(a, c.ax, c.ay);
  const vb = velocityAt(b, c.ax, c.ay);
  const rvx = vb.x - va.x, rvy = vb.y - va.y;
  const vn = rvx * c.nx + rvy * c.ny;
  if (vn > 0) return 0;
  const raX = c.ax - a.x, raY = c.ay - a.y;
  const rbX = c.ax - b.x, rbY = c.ay - b.y;
  const raCn = raX * c.ny - raY * c.nx;
  const rbCn = rbX * c.ny - rbY * c.nx;
  const kn = a.invMass + b.invMass + a.invInertia * raCn * raCn + b.invInertia * rbCn * rbCn;
  if (kn === 0) return 0;
  const rest = restitutionOn ? Math.max(a.rest, b.rest) : 0;
  const target = vn < -60 ? -vn * rest : 0; // restitution only for real hits
  const jn = (-(vn - target)) / kn;
  const ix = jn * c.nx, iy = jn * c.ny;
  applyImpulseAt(a, -ix, -iy, c.ax, c.ay);
  applyImpulseAt(b, ix, iy, c.ax, c.ay);
  // friction
  const tx = -c.ny, ty = c.nx;
  const va2 = velocityAt(a, c.ax, c.ay);
  const vb2 = velocityAt(b, c.ax, c.ay);
  const vt = (vb2.x - va2.x) * tx + (vb2.y - va2.y) * ty;
  const raCt = raX * ty - raY * tx;
  const rbCt = rbX * ty - rbY * tx;
  const kt = a.invMass + b.invMass + a.invInertia * raCt * raCt + b.invInertia * rbCt * rbCt;
  if (kt > 0) {
    const mu = Math.sqrt(a.fric * b.fric);
    let jt = -vt / kt;
    const maxF = Math.abs(jn) * mu;
    jt = Math.max(-maxF, Math.min(maxF, jt));
    applyImpulseAt(a, -jt * tx, -jt * ty, c.ax, c.ay);
    applyImpulseAt(b, jt * tx, jt * ty, c.ax, c.ay);
  }
  return Math.abs(vn);
}

function correctPosition(c) {
  const { a, b } = c;
  const total = a.invMass + b.invMass;
  if (total === 0) return;
  const slop = 0.5;
  const percent = 0.6;
  const correction = (Math.max(c.pen - slop, 0) / total) * percent;
  a.x -= c.nx * correction * a.invMass;
  a.y -= c.ny * correction * a.invMass;
  b.x += c.nx * correction * b.invMass;
  b.y += c.ny * correction * b.invMass;
}

function solveRopes(world) {
  for (const rope of world.ropes) {
    const { a, b } = rope;
    const cA = Math.cos(a.angle), sA = Math.sin(a.angle);
    const cB = Math.cos(b.angle), sB = Math.sin(b.angle);
    const pax = a.x + rope.ax * cA - rope.ay * sA;
    const pay = a.y + rope.ax * sA + rope.ay * cA;
    const pbx = b.x + rope.bx * cB - rope.by * sB;
    const pby = b.y + rope.bx * sB + rope.by * cB;
    const dx = pbx - pax, dy = pby - pay;
    const d = Math.hypot(dx, dy);
    if (d <= rope.rest || d === 0) continue;
    const nx = dx / d, ny = dy / d;
    const total = a.invMass + b.invMass;
    if (total === 0) continue;
    const corr = (d - rope.rest) / total * 0.5;
    a.x += nx * corr * a.invMass;
    a.y += ny * corr * a.invMass;
    b.x -= nx * corr * b.invMass;
    b.y -= ny * corr * b.invMass;
    // damp the stretch velocity a little so ropes settle
    const va = velocityAt(a, pax, pay);
    const vb = velocityAt(b, pbx, pby);
    const vn = (vb.x - va.x) * nx + (vb.y - va.y) * ny;
    if (vn > 0) {
      const j = vn / total * 0.2;
      applyImpulseAt(a, j * nx, j * ny, pax, pay);
      applyImpulseAt(b, -j * nx, -j * ny, pbx, pby);
    }
  }
}

// ---- world bounds: floor, walls, ceiling ----
function collideBounds(world, b) {
  const g = WORLD.groundY;
  const contacts = [];
  if (b.shape === 'circle') {
    if (b.y + b.r > g) {
      contacts.push({ ax: b.x, ay: g, nx: 0, ny: -1, pen: b.y + b.r - g, a: b, b: FLOOR });
      b.y = g - b.r;
    }
    if (b.x - b.r < 8) { contacts.push({ ax: 8, ay: b.y, nx: 1, ny: 0, pen: 8 - (b.x - b.r), a: b, b: FLOOR }); b.x = 8 + b.r; }
    if (b.x + b.r > WORLD.width - 8) { contacts.push({ ax: WORLD.width - 8, ay: b.y, nx: -1, ny: 0, pen: b.x + b.r - (WORLD.width - 8), a: b, b: FLOOR }); b.x = WORLD.width - 8 - b.r; }
    if (b.y - b.r < 4) { b.y = 4 + b.r; if (b.vy < 0) b.vy = -b.vy * 0.3; }
  } else {
    const verts = boxVertices(b);
    let deepest = 0;
    for (const v of verts) if (v.y > deepest) deepest = v.y;
    if (deepest > g) {
      const pen = deepest - g;
      contacts.push({ ax: b.x, ay: g, nx: 0, ny: -1, pen, a: b, b: FLOOR });
      b.y -= pen;
    }
    if (b.x - b.w / 2 < 8) b.x = 8 + b.w / 2;
    if (b.x + b.w / 2 > WORLD.width - 8) b.x = WORLD.width - 8 - b.w / 2;
    if (b.y - b.h / 2 < 4) b.y = 4 + b.h / 2;
  }
  return contacts;
}

// A stand-in static body for floor/wall contacts (invMass 0, so impulses only move the real body).
const FLOOR = { invMass: 0, invInertia: 0, rest: 0.3, fric: 0.7, x: 0, y: 0, vx: 0, vy: 0, av: 0 };

// ---- the step ----
export function stepWorld(world, dt, mouseSpring) {
  world.impacts.length = 0;
  const g = world.gravityFlipped ? -world.gravity : world.gravity;
  const bodies = world.bodies;

  // integrate
  for (const b of bodies) {
    if (b.static || b.pinned || b.sleeping) continue;
    b.vy += g * dt;
    // mild air drag so things settle instead of sliding forever
    b.vx *= 0.999;
    b.av *= 0.995;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.angle += b.av * dt;
  }

  // mouse spring: a spring-damper pulling the grabbed body to the cursor.
  // k and c are tuned for the 1/120 s substep: stable, firm, never teleporting.
  if (mouseSpring && mouseSpring.body) {
    const b = mouseSpring.body;
    if (!b.static && !b.pinned) {
      wakeBody(b);
      const k = 90, c = 14;
      const ax = (mouseSpring.x - b.x) * k - b.vx * c;
      const ay = (mouseSpring.y - b.y) * k - b.vy * c;
      b.vx += ax * dt;
      b.vy += ay * dt;
      b.av *= 0.9;
    }
  }

  // collide
  const contacts = [];
  for (let i = 0; i < bodies.length; i++) {
    const a = bodies[i];
    if (a.sleeping && a.static) continue;
    for (let j = i + 1; j < bodies.length; j++) {
      const b = bodies[j];
      if (a.sleeping && b.sleeping) continue;
      if (a.static && b.static) continue;
      // cheap broadphase: bounding circles
      const ra = a.shape === 'circle' ? a.r : Math.hypot(a.w, a.h) / 2;
      const rb = b.shape === 'circle' ? b.r : Math.hypot(b.w, b.h) / 2;
      const dx = b.x - a.x, dy = b.y - a.y;
      if (dx * dx + dy * dy > (ra + rb) * (ra + rb)) continue;
      const cs = collide(a, b);
      for (const c of cs) contacts.push(c);
    }
    // bounds
    for (const c of collideBounds(world, a)) contacts.push(c);
  }

  // solve: a few iterations of impulses, then positional correction
  for (let iter = 0; iter < WORLD.solverIterations; iter++) {
    for (const c of contacts) solveContact(c, iter === 0);
  }
  for (const c of contacts) correctPosition(c);
  solveRopes(world);

  // record hard impacts for sound + particles, then sleep bookkeeping
  for (const c of contacts) {
    const va = velocityAt(c.a, c.ax, c.ay);
    const vb = c.b === FLOOR ? { x: 0, y: 0 } : velocityAt(c.b, c.ax, c.ay);
    const vn = Math.abs((vb.x - va.x) * c.nx + (vb.y - va.y) * c.ny);
    if (vn > 140) {
      world.impacts.push({ x: c.ax, y: c.ay, strength: vn });
      if (vn > 420) wakeBody(c.a);
      if (c.b !== FLOOR && vn > 420) wakeBody(c.b);
    }
  }
  for (const b of bodies) {
    if (b.static || b.pinned) continue;
    const speed = Math.hypot(b.vx, b.vy) + Math.abs(b.av) * 20;
    if (speed < 12) {
      b.sleepTimer++;
      if (b.sleepTimer > 50) { b.sleeping = true; b.vx = 0; b.vy = 0; b.av = 0; }
    } else {
      b.sleepTimer = 0;
      b.sleeping = false;
    }
    // trails for fast balls
    if (b.kind === 'ball' || b.kind === 'star') {
      b.trail.push({ x: b.x, y: b.y });
      if (b.trail.length > 10) b.trail.shift();
    }
  }
  world.time += dt;
}

export function stepFixed(world, dt, mouseSpring) {
  const sub = WORLD.substeps;
  const h = dt / sub;
  for (let i = 0; i < sub; i++) stepWorld(world, h, mouseSpring);
}
