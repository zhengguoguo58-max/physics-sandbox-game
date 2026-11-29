// Tumbleworks — physics sandbox. Shared constants: world size, tools, challenges, palette.
// One clear job: the numbers every other module reads, so tuning lives in one place.

export const WORLD = {
  width: 1280,
  height: 800,
  groundY: 720,
  gravity: 1500,
  maxBodies: 140,
  substeps: 2,
  solverIterations: 10,
};

export const PALETTE = {
  skyTop: '#6fb7e8',
  skyMid: '#a8d8f0',
  skyBottom: '#fdf0d5',
  sun: '#ffd94d',
  hillFar: '#8fc3a3',
  hillNear: '#6faf8a',
  ground: '#8a5a33',
  groundTop: '#5da24a',
  wood: '#b07a3f',
  woodDark: '#7d5527',
  woodLight: '#d9a05b',
  metal: '#5b6b7a',
  metalLight: '#8fa3b5',
  rope: '#e8d9a8',
  ink: '#22303c',
  panel: 'rgba(20, 32, 44, 0.88)',
  panelEdge: 'rgba(255,255,255,0.14)',
  accent: '#ffb703',
  danger: '#e63946',
  good: '#43aa8b',
};

// Tools on the toolbar. id, label, key, hint shown in the bottom bar.
export const TOOLS = [
  { id: 'grab', label: 'Grab', key: '1', hint: 'Drag parts around — fling them to throw' },
  { id: 'ball', label: 'Ball', key: '2', hint: 'Click to drop a bouncy ball' },
  { id: 'crate', label: 'Crate', key: '3', hint: 'Click to drop a wooden crate' },
  { id: 'plank', label: 'Plank', key: '4', hint: 'Click to drop a plank — drag to aim its angle' },
  { id: 'wheel', label: 'Wheel', key: '5', hint: 'Click to drop a wheel — it rolls!' },
  { id: 'bomb', label: 'Bomb', key: '6', hint: 'Click to plant a bomb — it blows up!' },
  { id: 'rope', label: 'Rope', key: '7', hint: 'Click two parts to tie them with a rope' },
  { id: 'pin', label: 'Pin', key: '8', hint: 'Click a part to pin it in place — click again to free it' },
  { id: 'erase', label: 'Erase', key: '9', hint: 'Click a part to remove it' },
];

// Challenge cards: goals beyond free play. Each has an id, title, blurb and a target.
export const CHALLENGES = [
  {
    id: 'tower',
    title: 'Tower Up',
    blurb: 'Stack crates so the top passes the red line',
    target: 'Top of stack above the line',
  },
  {
    id: 'targets',
    title: 'Target Practice',
    blurb: 'Knock all 5 red targets off their stands',
    target: '0 targets left standing',
  },
  {
    id: 'star',
    title: 'Star Catch',
    blurb: 'Get the golden star ball into the basket',
    target: 'Star ball inside the basket',
  },
];

// Colours for spawned balls, cycled so a scene reads as built, not dumped.
export const BALL_COLORS = ['#ef476f', '#ffd166', '#06d6a0', '#118ab2', '#9b5de5', '#f15bb5'];
