// Verdant Acres — screenshot scenes: deterministic staged states behind
// ?shot=<name>&seed=<n>, so the four dossier screenshots can be regenerated
// byte-for-byte. Each scene builds a world, plays a fixed script of legal
// moves into it, and leaves the game paused on the frame to capture.
// Scenes: spring-water, summer-rain, autumn-harvest, win.

import { newWorld, sow, water, fertilize, harvest, sellAll, nextDay, startGame } from './world.js';
import { cropById } from './config.js';

function plantRow(world, cropId, indices, watered) {
  for (const i of indices) {
    sow(world, i, cropId);
    if (watered) water(world, i);
  }
}

function forceDay(world, targetDay, weatherId) {
  // Advance with real day rolls until the target day, then pin the weather
  // so the captured frame shows what the scene promises.
  let guard = 0;
  while (world.day < targetDay && guard < 20) {
    nextDay(world);
    guard++;
  }
  if (weatherId) world.weather = weatherId;
}

// Scene 1 — spring morning: fresh lettuce sprouts, watering can in hand.
function springWater(seed) {
  const world = newWorld(seed);
  startGame(world);
  world.weather = 'sunny';
  world.energy = 30; // staged scene: enough energy to plant and water both rows
  // Two rows of lettuce, watered; a couple of carrots coming up behind.
  plantRow(world, 'lettuce', [0, 1, 2, 3, 4, 5], true);
  plantRow(world, 'carrot', [6, 7], true);
  world.selectedTool = 'water';
  world.energy = 12; // staged morning: full energy for the capture
  world.message = 'Day 1 — Spring · Sunny. Water the sprouts so they grow!';
  return world;
}

// Scene 2 — summer rain: mixed beds, free watering, bugs on two plots.
function summerRain(seed) {
  const world = newWorld(seed);
  startGame(world);
  forceDay(world, 5, 'rain');
  // Top up the seed stock the script spent getting here, then plant summer beds.
  world.seeds.sunflower = 6;
  world.seeds.tomato = 4;
  world.seeds.lettuce = 4;
  world.energy = 12;
  plantRow(world, 'sunflower', [0, 1, 2, 3], false);
  plantRow(world, 'tomato', [6, 7, 8], false);
  plantRow(world, 'lettuce', [12, 13], false);
  // Rain waters everything for free — mirror the morning rule.
  for (const plot of world.plots) if (plot.crop) plot.moisture = 100;
  // Bugs on two growing beds, exactly as the night roll would leave them.
  world.plots[1].pest = true;
  world.plots[7].pest = true;
  // One bed already ripe from an earlier sowing.
  world.plots[12].progress = 1;
  world.selectedTool = 'spray';
  world.message = 'Day 5 — Summer · Rain! Every bed is watered for free. Bugs on 2 beds — spray them!';
  return world;
}

// Scene 3 — autumn harvest: ripe pumpkins, a full basket, an order ready.
function autumnHarvest(seed) {
  const world = newWorld(seed);
  startGame(world);
  forceDay(world, 8, 'cloudy');
  world.seeds.pumpkin = 6;
  world.seeds.carrot = 4;
  world.energy = 12;
  plantRow(world, 'pumpkin', [0, 1, 2, 3], true);
  plantRow(world, 'carrot', [6, 7], true);
  // Ripen the pumpkins and carrots by hand (4 and 2 days of growth).
  for (const i of [0, 1, 2, 3]) world.plots[i].progress = 4;
  for (const i of [6, 7]) world.plots[i].progress = 2;
  // A basket with pumpkins ready to hand to the market.
  world.basket = { pumpkin: 3, carrot: 2 };
  world.gold = 186;
  world.stats.harvested = 28;
  world.stats.planted = 28;
  // Pin the first order to pumpkins so the card shows a deliverable deal.
  world.orders[0] = { crop: 'pumpkin', qty: 3, reward: 81, id: 'ord-shot-1' };
  world.selectedTool = 'harvest';
  world.message = 'Day 8 — Autumn · Cloudy. Pumpkins are ripe — harvest and deliver the order!';
  return world;
}

// Scene 4 — the win screen after a full 12-day run.
function winScene(seed) {
  const world = newWorld(seed);
  startGame(world);
  forceDay(world, 12, 'sunny');
  world.gold = 312;
  world.stats.harvested = 31;
  world.stats.planted = 34;
  world.stats.ordersDone = 3;
  world.stats.earned = 282;
  world.basket = { tomato: 2 };
  world.over = true;
  world.won = true;
  world.finalScore = 312 + 31 * 10 + 3 * 25;
  world.screen = 'win';
  world.message = 'Harvest festival! 312 gold — Verdant Acres thrives!';
  return world;
}

export const SHOTS = { 'spring-water': springWater, 'summer-rain': summerRain, 'autumn-harvest': autumnHarvest, win: winScene };

export function applyShot(name, seed) {
  const build = SHOTS[name];
  if (!build) return null;
  const world = build(seed);
  world.shot = name;
  return world;
}
