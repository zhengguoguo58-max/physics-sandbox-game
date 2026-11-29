# Tumbleworks — Physics Sandbox

Build, stack, smash. A 2D physics sandbox that runs offline in a desktop browser
from its own files — no build step, no network, no dependencies.

## Play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static server).

- **Grab** (1): drag parts around, fling them to throw.
- **Ball** (2), **Crate** (3), **Plank** (4), **Wheel** (5): click to drop parts.
  Drag with the plank tool to aim its angle.
- **Bomb** (6): click to plant a bomb — it blows up after a short fuse.
- **Rope** (7): click two parts to tie them together.
- **Pin** (8): click a part to pin it in place, click again to free it.
- **Erase** (9): click a part to remove it.
- **G**: flip gravity. **Clear** empties the scene. **Reset scene** rebuilds the opening tower.

## Challenges

Three goals beyond free play, on the left panel — click one to load its scene:

1. **Tower Up** — stack crates so the top passes the red line.
2. **Target Practice** — knock all 5 red targets off their stands.
3. **Star Catch** — get the golden star ball into the basket.

Each completed challenge earns a star and 500 points. Impacts and explosions
score points too.

## How it works

A from-scratch rigid-body engine (`game/src/physics.js`): circles and boxes with
gravity, impulse collisions, friction, restitution, stacking, sleeping bodies,
ropes and a mouse spring. Sound is synthesized live with WebAudio — no audio
files. Everything is drawn on canvas with a warm dawn sky, wooden crates, and
particles, screen shake and floating score text for impact.

## Screenshots

`screenshots/` holds four real renders of the game, taken in headless Chrome
with `?shot=<name>&seed=1`:

- `1-cover.jpg` — the tower mid-collapse, wrecking ball and bomb
- `2-build.jpg` — a plank bridge with a wheel rolling across
- `3-smash.jpg` — a crate wall blowing up
- `4-challenge.jpg` — the star ball dropping into the basket

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the
  output and writes `dossier.json` with the vendored make.fun library.
- `game/index.html` — the page: canvas, toolbar, challenge panel, hint bar.
- `game/src/` — one file per job: `config`, `random`, `physics`, `world`,
  `render`, `input`, `audio`, `particles`, `shots`, `main`.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

## License

MIT — see `LICENSE`.
