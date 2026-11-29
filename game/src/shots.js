// Tumbleworks — screenshot scenes. One clear job: build a scene for `?shot=` and
// pre-step it, so a screenshot taken right after load already shows the game
// mid-action. After the pre-step the world freezes, so the shot is stable no
// matter how long the browser waits before capturing it.

import { makeRng } from './random.js';
import { stepFixed } from './physics.js';
import { updateEffects } from './particles.js';
import { updateGame, buildTowerScene, buildBridgeScene, buildSmashScene, buildStarScene } from './world.js';

// Each shot: [scene builder, steps to pre-run, scripted events by step].
// The event list runs while pre-stepping, so explosions and throws land mid-flight.
const SHOTS = {
  cover: {
    build: buildTowerScene,
    steps: 38,
    events: [],
  },
  build: {
    build: buildBridgeScene,
    steps: 125,
    events: [],
  },
  smash: {
    build: buildSmashScene,
    steps: 92,
    events: [],
  },
  challenge: {
    build: buildStarScene,
    steps: 65,
    events: [],
  },
};

export function runShot(game, name, seed, stepOverride) {
  const shot = SHOTS[name] ?? SHOTS.cover;
  game.rng = makeRng(seed);
  game.shotMode = true;
  shot.build(game);
  const totalSteps = stepOverride ?? shot.steps;
  const dt = 1 / 60;
  let eventIndex = 0;
  for (let i = 0; i < totalSteps; i++) {
    while (eventIndex < shot.events.length && shot.events[eventIndex].at === i) {
      shot.events[eventIndex].run(game);
      eventIndex++;
    }
    stepFixed(game.world, dt, game.mouse.spring);
    updateGame(game, dt);
    updateEffects(game.fx, dt);
  }
  game.frozen = true;
}

export function shotNames() {
  return Object.keys(SHOTS);
}
