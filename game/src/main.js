// Tumbleworks — boot and the game loop. One clear job: wire the canvas, the DOM
// toolbar and panels, the input and the render together, and run the fixed-timestep
// loop. `?shot=<name>&seed=<n>` builds a frozen screenshot scene instead.

import { WORLD, TOOLS, CHALLENGES } from './config.js';
import { createGame, buildDefaultScene, buildTowerScene, buildStarScene, clearDynamic, updateGame } from './world.js';
import { stepFixed } from './physics.js';
import { updateEffects } from './particles.js';
import { renderGame } from './render.js';
import { attachInput, selectTool } from './input.js';
import { setMuted } from './audio.js';
import { runShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = WORLD.width;
canvas.height = WORLD.height;

const game = createGame();
window.Tumbleworks = game;

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') ?? 20261130) || 20261130;

if (shotName) {
  const stepOverride = params.get('steps') ? Number(params.get('steps')) : undefined;
  runShot(game, shotName, seed, stepOverride);
} else {
  buildDefaultScene(game);
}

attachInput(canvas, game);

// ---- DOM wiring ----
const toolButtons = [...document.querySelectorAll('[data-tool]')];
const hintBar = document.getElementById('hint');
const scoreEl = document.getElementById('score');
const starsEl = document.getElementById('stars');
const messageEl = document.getElementById('message');
const challengeList = document.getElementById('challenges');

function buildChallengeCards() {
  challengeList.innerHTML = '';
  for (const ch of CHALLENGES) {
    const card = document.createElement('button');
    card.className = 'challenge';
    card.dataset.challenge = ch.id;
    card.innerHTML = `<span class="challenge-title">${ch.title}</span>` +
      `<span class="challenge-blurb">${ch.blurb}</span>` +
      `<span class="challenge-bar"><span class="challenge-fill"></span></span>`;
    card.addEventListener('click', () => {
      if (ch.id === 'tower') buildTowerScene(game);
      else if (ch.id === 'star') buildStarScene(game);
      else buildDefaultScene(game);
      game.message = `${ch.title}: ${ch.blurb}`;
      game.messageTimer = 3;
    });
    challengeList.appendChild(card);
  }
}
buildChallengeCards();

for (const btn of toolButtons) {
  btn.addEventListener('click', () => selectTool(game, btn.dataset.tool));
}

document.getElementById('btn-gravity').addEventListener('click', () => {
  game.world.gravityFlipped = !game.world.gravityFlipped;
  game.message = game.world.gravityFlipped ? 'Gravity flipped — everything floats up!' : 'Gravity back to normal.';
  game.messageTimer = 2;
});

document.getElementById('btn-clear').addEventListener('click', () => {
  clearDynamic(game);
  game.message = 'Cleared! A blank canvas — build something new.';
  game.messageTimer = 2;
});

document.getElementById('btn-reset').addEventListener('click', () => {
  buildDefaultScene(game);
  game.message = 'Scene reset — the tower is back!';
  game.messageTimer = 2;
});

document.getElementById('btn-sound').addEventListener('click', (e) => {
  const muted = !game.audio.muted;
  setMuted(game.audio, muted);
  e.currentTarget.textContent = muted ? 'Sound: Off' : 'Sound: On';
});

let lastScore = -1;
let lastStars = -1;
let lastTool = '';
let lastHint = '';

function syncUI() {
  if (game.score !== lastScore) { scoreEl.textContent = String(game.score); lastScore = game.score; }
  if (game.stars !== lastStars) { starsEl.textContent = '★'.repeat(game.stars) + '☆'.repeat(Math.max(0, 3 - game.stars)); lastStars = game.stars; }
  if (game.tool !== lastTool) {
    lastTool = game.tool;
    for (const btn of toolButtons) btn.classList.toggle('active', btn.dataset.tool === game.tool);
    const tool = TOOLS.find((t) => t.id === game.tool);
    const hint = tool ? `${tool.label} — ${tool.hint}` : '';
    if (hint !== lastHint) { hintBar.textContent = hint; lastHint = hint; }
  }
  for (const card of challengeList.children) {
    const ch = game.challenges[card.dataset.challenge];
    const fill = card.querySelector('.challenge-fill');
    if (fill) fill.style.width = `${Math.round((ch?.progress ?? 0) * 100)}%`;
    card.classList.toggle('done', !!ch?.done);
  }
  if (game.messageTimer > 0) {
    messageEl.textContent = game.message;
    messageEl.classList.add('show');
  } else {
    messageEl.classList.remove('show');
  }
}

// Fit the 1280x800 stage to the window, keeping the aspect ratio.
function fitStage() {
  const stage = document.getElementById('stage');
  const s = Math.min(window.innerWidth / WORLD.width, window.innerHeight / WORLD.height);
  stage.style.transform = `scale(${Math.min(1.4, s)})`;
}
window.addEventListener('resize', fitStage);
fitStage();

// ---- the loop: fixed 1/60 s steps, render every frame ----
let last = performance.now();
let accumulator = 0;

function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 0.1) dt = 0.1;
  if (!game.frozen) {
    accumulator += dt;
    const step = 1 / 60;
    let guard = 0;
    while (accumulator >= step && guard < 5) {
      stepFixed(game.world, step, game.mouse.spring);
      updateGame(game, step);
      updateEffects(game.fx, step);
      accumulator -= step;
      guard++;
    }
    if (guard >= 5) accumulator = 0;
  }
  renderGame(ctx, game);
  syncUI();
}

requestAnimationFrame(frame);
