// Verdant Acres — game state and rules: the whole economy in one place.
// State is plain data so the renderer, the input layer and the tests all read
// the same truth. Every player action returns { ok, message } and never throws
// on bad input; the day roll is the only place randomness enters.

import {
  CROPS, cropById, SEASONS, WEATHERS, GOAL_GOLD, TOTAL_DAYS, DAYS_PER_SEASON,
  PLOT_COUNT, ENERGY_PER_DAY, START_GOLD, START_SEEDS, START_FERTILIZER,
  START_SPRAY, FERTILIZER_PRICE, SPRAY_PRICE, ORDER_MULTIPLIER, SEASON_BONUS,
  seasonOfDay,
} from './config.js';
import { makeRng } from './random.js';
import { emptyPlot, isEmpty, isReady, growOneDay, dryOneDay, spawnPests } from './garden.js';

export function newWorld(seed) {
  const rng = makeRng(seed >>> 0 || 1);
  const plots = [];
  for (let i = 0; i < PLOT_COUNT; i++) plots.push(emptyPlot());
  const world = {
    seed: seed >>> 0 || 1,
    screen: 'title', // title | play | win | lose | help (help remembers the screen under it)
    screenBeforeHelp: 'title',
    day: 1,
    season: 0,
    weather: 'sunny',
    gold: START_GOLD,
    energy: ENERGY_PER_DAY,
    seeds: { ...START_SEEDS },
    fertilizer: START_FERTILIZER,
    spray: START_SPRAY,
    basket: {}, // crop id -> count
    plots,
    orders: [],
    stats: { planted: 0, harvested: 0, sold: 0, ordersDone: 0, earned: 0, watered: 0 },
    message: 'Welcome to Verdant Acres! Plant seeds, water them, harvest and sell.',
    log: [],
    selectedTool: 'lettuce', // a crop id, or 'water' | 'fertilizer' | 'spray' | 'harvest'
    muted: false,
    over: false,
    won: false,
    finalScore: 0,
    _rng: rng,
  };
  rollOrders(world, true);
  return world;
}

export function seasonIndex(world) {
  return seasonOfDay(world.day);
}

export function season(world) {
  return SEASONS[seasonIndex(world)];
}

// Today's sell price for one unit of a crop: base price, +50% in its season.
export function sellPrice(world, cropId) {
  const crop = cropById(cropId);
  const bonus = crop.season === seasonIndex(world) ? SEASON_BONUS : 1;
  return Math.round(crop.sell * bonus);
}

export function basketCount(world) {
  let n = 0;
  for (const id of Object.keys(world.basket)) n += world.basket[id];
  return n;
}

export function basketValue(world) {
  let total = 0;
  for (const id of Object.keys(world.basket)) total += world.basket[id] * sellPrice(world, id);
  return total;
}

export function score(world) {
  return world.gold + world.stats.harvested * 10 + world.stats.ordersDone * 25;
}

function say(world, text) {
  world.message = text;
  world.log.push(`Day ${world.day}: ${text}`);
  if (world.log.length > 40) world.log.shift();
}

function spendEnergy(world) {
  if (world.energy <= 0) return false;
  world.energy -= 1;
  return true;
}

// ---- player actions ----

export function buySeed(world, cropId) {
  const crop = cropById(cropId);
  if (!crop) return { ok: false, message: 'No such crop.' };
  if (world.gold < crop.seed) {
    return { ok: false, message: `Not enough gold for ${crop.name} seed (${crop.seed}g).` };
  }
  world.gold -= crop.seed;
  world.seeds[cropId] = (world.seeds[cropId] || 0) + 1;
  say(world, `Bought 1 ${crop.name} seed for ${crop.seed} gold.`);
  return { ok: true, message: world.message };
}

export function buyFertilizer(world) {
  if (world.gold < FERTILIZER_PRICE) return { ok: false, message: 'Not enough gold for fertilizer.' };
  world.gold -= FERTILIZER_PRICE;
  world.fertilizer += 1;
  say(world, `Bought fertilizer for ${FERTILIZER_PRICE} gold.`);
  return { ok: true, message: world.message };
}

export function buySpray(world) {
  if (world.gold < SPRAY_PRICE) return { ok: false, message: 'Not enough gold for bug spray.' };
  world.gold -= SPRAY_PRICE;
  world.spray += 1;
  say(world, `Bought bug spray for ${SPRAY_PRICE} gold.`);
  return { ok: true, message: world.message };
}

export function sow(world, plotIndex, cropId) {
  const plot = world.plots[plotIndex];
  const crop = cropById(cropId);
  if (!plot || !crop) return { ok: false, message: 'Nothing to plant there.' };
  if (!isEmpty(plot)) return { ok: false, message: 'That bed is already planted.' };
  if ((world.seeds[cropId] || 0) <= 0) {
    return { ok: false, message: `No ${crop.name} seeds left — buy more first.` };
  }
  if (!spendEnergy(world)) return { ok: false, message: 'Out of energy for today. Sleep to recover.' };
  world.seeds[cropId] -= 1;
  plot.crop = cropId;
  plot.progress = 0;
  plot.moisture = 0;
  plot.fertilized = false;
  plot.pest = false;
  world.stats.planted += 1;
  say(world, `Planted ${crop.name}. Water it so it can grow!`);
  return { ok: true, message: world.message };
}

export function water(world, plotIndex) {
  const plot = world.plots[plotIndex];
  if (!plot) return { ok: false, message: 'Nothing there.' };
  if (isEmpty(plot)) return { ok: false, message: 'Nothing planted in that bed.' };
  if (plot.moisture >= 100) return { ok: false, message: 'That soil is already soaked.' };
  if (!spendEnergy(world)) return { ok: false, message: 'Out of energy for today. Sleep to recover.' };
  plot.moisture = 100;
  world.stats.watered += 1;
  say(world, 'Watered the bed. The soil will stay damp into tomorrow.');
  return { ok: true, message: world.message };
}

export function fertilize(world, plotIndex) {
  const plot = world.plots[plotIndex];
  if (!plot) return { ok: false, message: 'Nothing there.' };
  if (isEmpty(plot)) return { ok: false, message: 'Nothing planted in that bed.' };
  if (isReady(plot)) return { ok: false, message: 'That crop is already ripe — harvest it instead.' };
  if (world.fertilizer <= 0) return { ok: false, message: 'No fertilizer left — buy more first.' };
  if (!spendEnergy(world)) return { ok: false, message: 'Out of energy for today. Sleep to recover.' };
  world.fertilizer -= 1;
  plot.fertilized = true;
  plot.progress = Math.min(cropById(plot.crop).days, plot.progress + 0.5);
  say(world, 'Fertilized! This crop grows half a day faster.');
  return { ok: true, message: world.message };
}

export function sprayPlot(world, plotIndex) {
  const plot = world.plots[plotIndex];
  if (!plot) return { ok: false, message: 'Nothing there.' };
  if (!plot.pest) return { ok: false, message: 'No bugs on that bed.' };
  if (world.spray <= 0) return { ok: false, message: 'No bug spray left — buy more first.' };
  if (!spendEnergy(world)) return { ok: false, message: 'Out of energy for today. Sleep to recover.' };
  world.spray -= 1;
  plot.pest = false;
  say(world, 'Sprayed the bugs away. The crop can grow again.');
  return { ok: true, message: world.message };
}

export function harvest(world, plotIndex) {
  const plot = world.plots[plotIndex];
  if (!plot) return { ok: false, message: 'Nothing there.' };
  if (isEmpty(plot)) return { ok: false, message: 'Nothing planted in that bed.' };
  if (!isReady(plot)) {
    const crop = cropById(plot.crop);
    return { ok: false, message: `${crop.name} is not ripe yet (${Math.floor(plot.progress)}/${crop.days} days).` };
  }
  const crop = cropById(plot.crop);
  world.basket[plot.crop] = (world.basket[plot.crop] || 0) + 1;
  world.stats.harvested += 1;
  plot.crop = null;
  plot.progress = 0;
  plot.moisture = 0;
  plot.fertilized = false;
  plot.pest = false;
  say(world, `Harvested ${crop.name}! It is in your basket — sell it at the market.`);
  return { ok: true, message: world.message };
}

export function sellAll(world) {
  const count = basketCount(world);
  if (count === 0) return { ok: false, message: 'Your basket is empty — harvest something first.' };
  const value = basketValue(world);
  world.gold += value;
  world.stats.earned += value;
  world.stats.sold += count;
  world.basket = {};
  say(world, `Sold ${count} crops for ${value} gold!`);
  return { ok: true, message: world.message, value };
}

// ---- market orders ----

function makeOrder(world) {
  const rng = world._rng;
  // Prefer the current season's crops, but any crop can be ordered.
  const inSeason = CROPS.filter((c) => c.season === seasonIndex(world));
  const pool = rng.chance(0.7) ? inSeason : CROPS;
  const crop = rng.pick(pool);
  const qty = rng.int(2, 7);
  const unit = Math.round(sellPrice(world, crop.id) * ORDER_MULTIPLIER);
  return { crop: crop.id, qty, reward: qty * unit, id: `ord-${world.day}-${Math.floor(rng.next() * 1e9)}` };
}

export function rollOrders(world, initial = false) {
  let added = 0;
  while (world.orders.length < 3) {
    world.orders.push(makeOrder(world));
    added += 1;
  }
  if (!initial && added > 0) say(world, 'A new market order came in!');
}

export function fulfillOrder(world, orderIndex) {
  const order = world.orders[orderIndex];
  if (!order) return { ok: false, message: 'No such order.' };
  const have = world.basket[order.crop] || 0;
  if (have < order.qty) {
    const crop = cropById(order.crop);
    return { ok: false, message: `Need ${order.qty} ${crop.name} in the basket (have ${have}).` };
  }
  world.basket[order.crop] -= order.qty;
  if (world.basket[order.crop] === 0) delete world.basket[order.crop];
  world.gold += order.reward;
  world.stats.earned += order.reward;
  world.stats.ordersDone += 1;
  world.orders.splice(orderIndex, 1);
  const crop = cropById(order.crop);
  say(world, `Order done! Delivered ${order.qty} ${crop.name} for ${order.reward} gold.`);
  return { ok: true, message: world.message, reward: order.reward };
}

// ---- days ----

export function rollWeather(world) {
  const w = world._rng.weighted(WEATHERS);
  world.weather = w.id;
  return w;
}

export function nextDay(world) {
  if (world.over) return { ok: false, message: 'The season is over.' };
  const seasonIdx = seasonIndex(world);
  // Grow, then dry the soil.
  for (const plot of world.plots) growOneDay(plot, seasonIdx, world.weather);
  for (const plot of world.plots) dryOneDay(plot);
  const pests = spawnPests(world.plots, world._rng);

  world.day += 1;
  world.energy = ENERGY_PER_DAY;
  rollOrders(world);

  if (world.day > TOTAL_DAYS) {
    world.over = true;
    world.won = world.gold >= GOAL_GOLD;
    world.finalScore = score(world);
    world.screen = world.won ? 'win' : 'lose';
    say(world, world.won
      ? `Harvest festival! ${world.gold} gold — Verdant Acres thrives!`
      : `The 12 days are up with ${world.gold} gold. So close — try again!`);
    return { ok: true, message: world.message, ended: true, won: world.won };
  }

  // New morning: rain waters every bed for free.
  const w = rollWeather(world);
  if (w.id === 'rain') {
    for (const plot of world.plots) if (plot.crop) plot.moisture = 100;
    say(world, `Day ${world.day} — ${season(world).zh} · Rain! Every bed is watered for free.`);
  } else {
    say(world, `Day ${world.day} — ${season(world).zh} · ${w.zh}.`);
  }
  if (pests > 0) say(world, `${world.message} Bugs appeared on ${pests} bed${pests > 1 ? 's' : ''} — spray them!`);
  return { ok: true, message: world.message, ended: false };
}

export function startGame(world) {
  // From the title screen, play begins. After a win or a loss the caller
  // builds a fresh world (newWorld) instead of reusing the finished one.
  if (world.screen !== 'title') return false;
  world.screen = 'play';
  say(world, 'Day 1 — Spring · Sunny. Plant your first seeds!');
  return true;
}
