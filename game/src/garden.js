// Verdant Acres — one garden plot: what lives in it and how it grows.
// A plot is { crop: string|null, progress: number, moisture: number (0..100),
// fertilized: boolean, pest: boolean }. `progress` counts grown days; a crop
// is ready when progress reaches its `days`. Growth only happens on a day a
// plot is moist; winter halves the day's growth; a pest blocks growth until
// it is sprayed away. Moisture survives from one day to the next.

import {
  CROPS, cropById, MOISTURE_DECAY, PEST_CHANCE, MAX_NEW_PESTS, WINTER_GROWTH,
} from './config.js';

export function emptyPlot() {
  return { crop: null, progress: 0, moisture: 0, fertilized: false, pest: false };
}

export function isEmpty(plot) {
  return plot.crop === null;
}

export function isReady(plot) {
  if (!plot.crop) return false;
  return plot.progress >= cropById(plot.crop).days;
}

// Growth stage for drawing: 0 = just sprouted, 1 = growing, 2 = mature.
export function growthStage(plot) {
  if (!plot.crop) return -1;
  const crop = cropById(plot.crop);
  const ratio = plot.progress / crop.days;
  if (ratio >= 1) return 2;
  if (ratio >= 0.45) return 1;
  return 0;
}

export function needsWater(plot) {
  return plot.crop !== null && !isReady(plot) && plot.moisture <= 0;
}

// One day of growth for a single plot. Returns a short note for the log, or ''.
export function growOneDay(plot, seasonIndex, weatherId) {
  if (!plot.crop) return '';
  if (plot.pest) return '';
  if (plot.moisture <= 0) return '';
  let gain = 1;
  if (seasonIndex === 3) gain *= WINTER_GROWTH;
  if (plot.fertilized) gain *= 1.5;
  plot.progress = Math.min(cropById(plot.crop).days, plot.progress + gain);
  plot.fertilized = false;
  return '';
}

// Moisture at the end of the day. Rain refills every plot in the morning
// (handled by world), so here it only ever falls.
export function dryOneDay(plot) {
  if (plot.moisture > 0) {
    plot.moisture = Math.max(0, plot.moisture - MOISTURE_DECAY);
  }
}

// Roll pests for the night: up to MAX_NEW_PESTS growing plots catch a pest.
export function spawnPests(plots, rng) {
  const candidates = [];
  for (let i = 0; i < plots.length; i++) {
    const p = plots[i];
    if (p.crop && !p.pest && !isReady(p)) candidates.push(i);
  }
  const shuffled = rng.shuffle(candidates);
  let added = 0;
  for (const i of shuffled) {
    if (added >= MAX_NEW_PESTS) break;
    if (rng.chance(PEST_CHANCE)) {
      plots[i].pest = true;
      added++;
    }
  }
  return added;
}

// The crop a plot shows in the basket / shop, with its current sell price.
export function cropList() {
  return CROPS;
}
