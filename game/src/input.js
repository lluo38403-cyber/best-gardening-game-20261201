// Verdant Acres — mouse and keyboard input.
// Clicks are hit-tested against the rects render.js computes, so the clickable
// area is always exactly the drawn area. Every action funnels through one
// `act` helper that plays the right sound and shows a floating "+Ng" note.

import { TOOLS, cropById } from './config.js';
import { isReady } from './garden.js';
import {
  buySeed, buyFertilizer, buySpray, sow, water, fertilize, sprayPlot, harvest,
  sellAll, fulfillOrder, nextDay, startGame,
} from './world.js';
import { sfx, setMuted } from './audio.js';
import { computeRects } from './render.js';

function inside(x, y, r) {
  return r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

// Convert a pointer event to logical canvas pixels (the canvas is scaled by CSS).
function toLogical(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * 1280,
    y: ((event.clientY - rect.top) / rect.height) * 720,
  };
}

export function attachInput(canvas, game) {
  canvas.addEventListener('click', (event) => {
    const p = toLogical(canvas, event);
    handleClick(game, p.x, p.y);
  });

  canvas.addEventListener('mousemove', (event) => {
    const p = toLogical(canvas, event);
    game.hover = p;
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    handleKey(game, event.key);
  });
}

function floatNote(game, x, y, text) {
  const world = game.world;
  if (!world.fx) world.fx = [];
  world.fx.push({ x, y, text, born: performance.now() });
  if (world.fx.length > 12) world.fx.shift();
}

function act(game, result, sound, noteAt) {
  if (result.ok) {
    if (sound) sound();
    if (noteAt && typeof result.value === 'number') {
      floatNote(game, noteAt.x, noteAt.y, `+${result.value}g`);
    }
    return true;
  }
  sfx.error();
  game.world.message = result.message;
  return false;
}

function applyToolToPlot(game, plotIndex) {
  const world = game.world;
  const plot = world.plots[plotIndex];
  const tool = world.selectedTool;
  const center = { x: 0, y: 0 };
  const r = computeRects(world).plots[plotIndex];
  if (r) {
    center.x = r.x + r.w / 2;
    center.y = r.y + r.h / 2;
  }
  // A ripe crop is always harvested, whatever tool is held.
  if (plot.crop && isReady(plot)) {
    act(game, harvest(world, plotIndex), sfx.harvest);
    return;
  }
  if (tool === 'water') act(game, water(world, plotIndex), sfx.water);
  else if (tool === 'fertilizer') act(game, fertilize(world, plotIndex), sfx.fertilize);
  else if (tool === 'spray') act(game, sprayPlot(world, plotIndex), sfx.spray);
  else if (tool === 'harvest') act(game, harvest(world, plotIndex), sfx.harvest);
  else act(game, sow(world, plotIndex, tool), sfx.plant);
}

export function handleClick(game, x, y) {
  const world = game.world;
  const rects = computeRects(world);

  // Title / end screens: the big button in the middle.
  if (world.screen === 'title' || world.screen === 'win' || world.screen === 'lose') {
    if (inside(x, y, rects.start)) {
      sfx.click();
      game.restart();
    }
    return;
  }
  if (world.screen === 'help') {
    if (inside(x, y, rects.helpClose)) {
      sfx.click();
      world.screen = world.screenBeforeHelp;
    }
    return;
  }

  // Garden beds.
  for (let i = 0; i < rects.plots.length; i++) {
    if (inside(x, y, rects.plots[i])) {
      applyToolToPlot(game, i);
      return;
    }
  }

  // Tool buttons and their buy "+" zones (buy wins over select).
  for (const key of Object.keys(rects.buy)) {
    if (inside(x, y, rects.buy[key])) {
      if (key === 'fertilizer') act(game, buyFertilizer(world), sfx.coin);
      else if (key === 'spray') act(game, buySpray(world), sfx.coin);
      else act(game, buySeed(world, key), sfx.coin);
      return;
    }
  }
  for (const t of rects.tools) {
    if (inside(x, y, t)) {
      sfx.click();
      world.selectedTool = t.tool.kind === 'seed' ? t.tool.crop : t.tool.kind;
      const label = t.tool.kind === 'seed' ? cropById(t.tool.crop).name : t.tool.kind;
      world.message = `Selected ${label}. Click a bed to use it.`;
      return;
    }
  }

  // Sell all.
  if (inside(x, y, rects.sellAll)) {
    const sell = computeRects(world).sellAll;
    act(game, sellAll(world), sfx.coin, { x: sell.x + sell.w / 2, y: sell.y });
    return;
  }

  // Market orders.
  for (const o of rects.orders) {
    if (inside(x, y, o)) {
      const r = act(game, fulfillOrder(world, o.index), sfx.coin, { x: o.x + o.w - 60, y: o.y + 18 });
      if (r) {
        // A delivered order leaves a gap; refill next morning, not instantly.
      }
      return;
    }
  }

  // Bottom buttons.
  if (inside(x, y, rects.nextDay)) {
    const before = world.day;
    const result = nextDay(world);
    if (result.ok) {
      if (result.ended) (world.won ? sfx.win : sfx.lose)();
      else sfx.day();
    } else {
      sfx.error();
      world.message = result.message;
    }
    return;
  }
  if (inside(x, y, rects.help)) {
    sfx.click();
    world.screenBeforeHelp = world.screen;
    world.screen = 'help';
    return;
  }
  if (inside(x, y, rects.sound)) {
    world.muted = !world.muted;
    setMuted(world.muted);
    sfx.click();
    world.message = world.muted ? 'Sound off.' : 'Sound on.';
  }
}

export function handleKey(game, key) {
  const world = game.world;
  const k = key.toLowerCase();

  if (k === 'm') {
    world.muted = !world.muted;
    setMuted(world.muted);
    world.message = world.muted ? 'Sound off.' : 'Sound on.';
    return;
  }
  if (k === 'h') {
    if (world.screen === 'help') world.screen = world.screenBeforeHelp;
    else if (world.screen === 'play') {
      world.screenBeforeHelp = 'play';
      world.screen = 'help';
    }
    return;
  }
  if (k === 'enter') {
    if (world.screen === 'title' || world.screen === 'win' || world.screen === 'lose') {
      game.restart();
    }
    return;
  }
  if (k === ' ' || k === 'spacebar') {
    if (world.screen === 'play') {
      const result = nextDay(world);
      if (result.ok) (result.ended ? (world.won ? sfx.win : sfx.lose)() : sfx.day());
      else {
        sfx.error();
        world.message = result.message;
      }
    }
    return;
  }
  if (k === 'escape' && world.screen === 'help') {
    world.screen = world.screenBeforeHelp;
    return;
  }
  // Tool hotkeys 1-9.
  const tool = TOOLS.find((t) => t.key === k);
  if (tool && world.screen === 'play') {
    sfx.click();
    world.selectedTool = tool.kind === 'seed' ? tool.crop : tool.kind;
  }
}
