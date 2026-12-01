// Verdant Acres — bootstrap: build the world, wire input, run the loop.
// The canvas is a fixed 1280x720 logical surface scaled by CSS to fit the
// window, so clicks and screenshots are always in the same coordinates.
// ?shot=<name>&seed=<n> loads a staged screenshot scene instead of the title.
// The game exposes window.__verdant for the automated tests: the full state,
// the layout rects, and the same actions the UI calls.

import { VIEW } from './config.js';
import { newWorld, startGame } from './world.js';
import { render, computeRects } from './render.js';
import { attachInput } from './input.js';
import { applyShot } from './shots.js';
import { setMuted } from './audio.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const ctx = canvas.getContext('2d');

canvas.width = VIEW.W;
canvas.height = VIEW.H;

function seedFromQuery() {
  const params = new URLSearchParams(window.location.search);
  const seed = Number(params.get('seed'));
  return Number.isFinite(seed) && seed > 0 ? Math.floor(seed) : 20261201;
}

function shotFromQuery() {
  const params = new URLSearchParams(window.location.search);
  return params.get('shot') || '';
}

const seed = seedFromQuery();
const shotName = shotFromQuery();

let world = shotName ? applyShot(shotName, seed) || newWorld(seed) : newWorld(seed);
if (!shotName) {
  // Fresh load shows the title screen.
  world.screen = 'title';
}
world.fx = [];

const game = {
  get world() {
    return world;
  },
  canvas,
  hover: null,
  restart() {
    const muted = world.muted;
    world = newWorld(seed);
    world.muted = muted;
    setMuted(muted);
    world.fx = [];
    world.screen = 'play';
    world.message = 'Day 1 — Spring · Sunny. Plant your first seeds!';
  },
};

attachInput(canvas, game);

// Keep the live region in sync for screen readers.
let lastStatus = '';
function syncStatus() {
  const s = world.screen === 'title'
    ? 'Verdant Acres. Press Enter to start planting.'
    : `Day ${world.day} of 12, ${world.gold} gold, ${world.energy} energy. ${world.message}`;
  if (s !== lastStatus) {
    lastStatus = s;
    if (statusEl) statusEl.textContent = s;
  }
}

function frame(time) {
  render(ctx, world, time);
  syncStatus();
  requestAnimationFrame(frame);
}

// One synchronous paint before the loop starts, so a screenshot taken the
// moment the page loads already shows the scene.
render(ctx, world, performance.now());
requestAnimationFrame(frame);

// Test and automation hooks. The UI and the tests call the same actions.
window.__verdant = {
  version: '1.0.0',
  seed,
  shot: shotName || null,
  get world() {
    return world;
  },
  get game() {
    return game;
  },
  layout() {
    return computeRects(world);
  },
  newGame(nextSeed) {
    const muted = world.muted;
    world = newWorld(nextSeed || seed);
    world.muted = muted;
    setMuted(muted);
    world.fx = [];
    return world;
  },
  start() {
    return startGame(world);
  },
};
