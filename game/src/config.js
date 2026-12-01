// Verdant Acres — configuration: crops, seasons, weather, economy and layout.
// Every number the game runs on lives here, so balance can be tuned in one place.

export const VIEW = { W: 1280, H: 720 };

export const GOAL_GOLD = 300;
export const TOTAL_DAYS = 12;
export const DAYS_PER_SEASON = 3;
export const PLOT_COLS = 6;
export const PLOT_ROWS = 4;
export const PLOT_COUNT = PLOT_COLS * PLOT_ROWS;
export const ENERGY_PER_DAY = 12;
export const START_GOLD = 30;
export const MOISTURE_DECAY = 45;
export const PEST_CHANCE = 0.12;
export const MAX_NEW_PESTS = 2;
export const ORDER_MULTIPLIER = 1.5;
export const SEASON_BONUS = 1.5;
export const WINTER_GROWTH = 0.5;

// Crop table. `season` is the index into SEASONS where the crop sells at a bonus.
export const CROPS = [
  { id: 'lettuce', name: 'Lettuce', zh: '生菜', days: 1, seed: 2, sell: 5, season: 0,
    leaf: '#7ec850', fruit: '#a5dd6e', sprout: '#8fd45e' },
  { id: 'carrot', name: 'Carrot', zh: '胡萝卜', days: 2, seed: 3, sell: 8, season: 0,
    leaf: '#4da34d', fruit: '#e8821e', sprout: '#7ec850' },
  { id: 'sunflower', name: 'Sunflower', zh: '向日葵', days: 2, seed: 4, sell: 10, season: 1,
    leaf: '#4da34d', fruit: '#f2c230', sprout: '#8fd45e' },
  { id: 'tomato', name: 'Tomato', zh: '番茄', days: 3, seed: 5, sell: 14, season: 1,
    leaf: '#3f8f3f', fruit: '#d9392b', sprout: '#7ec850' },
  { id: 'pumpkin', name: 'Pumpkin', zh: '南瓜', days: 4, seed: 6, sell: 18, season: 2,
    leaf: '#3f8f3f', fruit: '#e8821e', sprout: '#8fd45e' },
];

export const cropById = (id) => CROPS.find((c) => c.id === id);

export const SEASONS = [
  { name: 'Spring', zh: '春天', skyTop: '#8ec9ee', skyBottom: '#dff3d8', ground: '#8a6b46', soil: '#6f4f30' },
  { name: 'Summer', zh: '夏天', skyTop: '#5fb2e8', skyBottom: '#cfeeda', ground: '#7d5f3c', soil: '#644527' },
  { name: 'Autumn', zh: '秋天', skyTop: '#e8b06a', skyBottom: '#f3e2c2', ground: '#8a6b46', soil: '#6f4f30' },
  { name: 'Winter', zh: '冬天', skyTop: '#a9bdd1', skyBottom: '#e8eef4', ground: '#7d7468', soil: '#5d5347' },
];

export const WEATHERS = [
  { id: 'sunny', name: 'Sunny', zh: '晴', weight: 5, icon: 'sun' },
  { id: 'cloudy', name: 'Cloudy', zh: '多云', weight: 3, icon: 'cloud' },
  { id: 'rain', name: 'Rain', zh: '雨', weight: 2, icon: 'rain' },
];

// Starting stock: enough seed to plant the first beds, a little fertilizer and spray.
export const START_SEEDS = { lettuce: 6, carrot: 2, sunflower: 0, tomato: 0, pumpkin: 0 };
export const START_FERTILIZER = 2;
export const START_SPRAY = 2;
export const FERTILIZER_PRICE = 3;
export const SPRAY_PRICE = 2;

// ---- layout (logical pixels, canvas is 1280x720) ----
export const GRID = { x: 24, y: 74, cols: PLOT_COLS, rows: PLOT_ROWS, plot: 108, gap: 14 };
export const PANEL = { x: 766, y: 74, w: 490, h: 632 };
export const TIP_BAR = { x: 24, y: 560, w: 718, h: 40 };
export const GOAL_BAR = { x: 24, y: 612, w: 718, h: 94 };
export const HEADER = { x: 0, y: 0, w: 1280, h: 58 };

export function plotRect(index) {
  const col = index % GRID.cols;
  const row = Math.floor(index / GRID.cols);
  return {
    x: GRID.x + col * (GRID.plot + GRID.gap),
    y: GRID.y + row * (GRID.plot + GRID.gap),
    w: GRID.plot,
    h: GRID.plot,
  };
}

export function plotCenter(index) {
  const r = plotRect(index);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

// Tool buttons: 3 columns x 3 rows inside the right panel.
export const TOOL_GRID = { x: PANEL.x + 4, y: 110, cols: 3, rows: 3, w: 156, h: 56, gap: 8 };

export function toolRect(slot) {
  const col = slot % TOOL_GRID.cols;
  const row = Math.floor(slot / TOOL_GRID.cols);
  return {
    x: TOOL_GRID.x + col * (TOOL_GRID.w + TOOL_GRID.gap),
    y: TOOL_GRID.y + row * (TOOL_GRID.h + TOOL_GRID.gap),
    w: TOOL_GRID.w,
    h: TOOL_GRID.h,
  };
}

// The nine tools, in button order. `kind` tells input handling what to do.
export const TOOLS = [
  { slot: 0, kind: 'seed', crop: 'lettuce', key: '1' },
  { slot: 1, kind: 'seed', crop: 'carrot', key: '2' },
  { slot: 2, kind: 'seed', crop: 'sunflower', key: '3' },
  { slot: 3, kind: 'seed', crop: 'tomato', key: '4' },
  { slot: 4, kind: 'seed', crop: 'pumpkin', key: '5' },
  { slot: 5, kind: 'water', key: '6' },
  { slot: 6, kind: 'fertilizer', key: '7' },
  { slot: 7, kind: 'spray', key: '8' },
  { slot: 8, kind: 'harvest', key: '9' },
];

export const BASKET_BOX = { x: PANEL.x + 4, y: 312, w: 482, h: 108 };
export const ORDERS_BOX = { x: PANEL.x + 4, y: 436, w: 482, h: 164 };
export const BUTTONS = {
  nextDay: { x: PANEL.x + 4, y: 616, w: 300, h: 52 },
  help: { x: PANEL.x + 316, y: 616, w: 78, h: 52 },
  sound: { x: PANEL.x + 404, y: 616, w: 78, h: 52 },
};

export function seasonOfDay(day) {
  return Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
}

export function seasonName(day) {
  return SEASONS[seasonOfDay(day)];
}
