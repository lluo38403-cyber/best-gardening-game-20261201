// Verdant Acres — everything on screen, drawn with plain Canvas 2D.
// The layout constants come from config.js; this file only paints. Input
// hit-testing reuses the same rects through computeRects(), so what you see
// is exactly what you can click.

import {
  VIEW, CROPS, cropById, GRID, PANEL, TIP_BAR, GOAL_BAR, HEADER, TOOL_GRID,
  TOOLS, BASKET_BOX, ORDERS_BOX, BUTTONS, GOAL_GOLD, TOTAL_DAYS,
  plotRect, toolRect,
} from './config.js';
import { isReady, growthStage } from './garden.js';
import { sellPrice, basketCount, basketValue, score, season } from './world.js';

const FONT = 'system-ui, "Segoe UI", sans-serif';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, weight = 600, align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function panel(ctx, x, y, w, h, fill = 'rgba(255,255,255,0.92)', stroke = '#c9b896') {
  ctx.fillStyle = fill;
  rr(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.stroke();
}

// ---- hit rects shared with input.js ----
export function computeRects(world) {
  const rects = {
    plots: [],
    tools: [],
    buy: {},
    sellAll: null,
    orders: [],
    nextDay: BUTTONS.nextDay,
    help: BUTTONS.help,
    sound: BUTTONS.sound,
    start: { x: VIEW.W / 2 - 130, y: 512, w: 260, h: 64 },
    again: { x: VIEW.W / 2 - 130, y: 512, w: 260, h: 64 },
    helpClose: { x: VIEW.W / 2 + 250, y: 118, w: 40, h: 40 },
  };
  for (let i = 0; i < world.plots.length; i++) rects.plots.push(plotRect(i));
  for (const t of TOOLS) rects.tools.push({ ...toolRect(t.slot), tool: t });
  // Buy "+" zones: right end of the seed / fertilizer / spray buttons.
  for (const t of TOOLS) {
    if (t.kind === 'seed' || t.kind === 'fertilizer' || t.kind === 'spray') {
      const r = toolRect(t.slot);
      rects.buy[t.kind === 'seed' ? t.crop : t.kind] = { x: r.x + r.w - 36, y: r.y + 6, w: 30, h: 30 };
    }
  }
  rects.sellAll = { x: BASKET_BOX.x + BASKET_BOX.w - 128, y: BASKET_BOX.y + BASKET_BOX.h - 42, w: 116, h: 32 };
  world.orders.forEach((order, i) => {
    rects.orders.push({
      x: ORDERS_BOX.x + 12, y: ORDERS_BOX.y + 34 + i * 42, w: ORDERS_BOX.w - 24, h: 36,
      order, index: i,
    });
  });
  return rects;
}

// ---- plants ----

function drawSoil(ctx, r, moisture) {
  const wet = moisture > 0;
  ctx.fillStyle = wet ? '#5a3d22' : '#7a5636';
  rr(ctx, r.x, r.y, r.w, r.h, 10);
  ctx.fill();
  ctx.strokeStyle = wet ? '#4a3018' : '#6b4a2c';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 3;
  for (let i = 1; i <= 2; i++) {
    const y = r.y + (r.h / 3) * i;
    ctx.beginPath();
    ctx.moveTo(r.x + 10, y);
    ctx.lineTo(r.x + r.w - 10, y);
    ctx.stroke();
  }
  if (wet) {
    ctx.fillStyle = 'rgba(90,160,255,0.85)';
    for (const [dx, dy] of [[18, 16], [r.w - 24, 22], [r.w / 2, r.h - 18]]) {
      ctx.beginPath();
      ctx.arc(r.x + dx, r.y + dy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawLeaf(ctx, x, y, size, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -size / 2, size / 3.2, size / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPlant(ctx, cx, cy, crop, stage, time) {
  const sway = Math.sin(time / 700 + cx / 90) * 2;
  if (stage === 0) {
    drawLeaf(ctx, cx - 4, cy + 8, 16, -0.5, crop.sprout);
    drawLeaf(ctx, cx + 4, cy + 8, 16, 0.5, crop.sprout);
    return;
  }
  // Stem.
  ctx.strokeStyle = '#3f8f3f';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx, cy + 18);
  ctx.quadraticCurveTo(cx + sway, cy - 6, cx + sway * 1.5, cy - 22);
  ctx.stroke();
  drawLeaf(ctx, cx - 8, cy - 2, 20, -0.7, crop.leaf);
  drawLeaf(ctx, cx + 8, cy - 6, 20, 0.7, crop.leaf);
  if (stage === 1) {
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(cx + sway, cy - 26, 6, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  // Mature fruit, one shape per crop.
  const fx = cx + sway;
  const fy = cy - 28;
  ctx.fillStyle = crop.fruit;
  if (crop.id === 'lettuce') {
    for (const [dx, dy, r] of [[-10, 0, 11], [10, 0, 11], [0, -8, 12], [0, 6, 10]]) {
      ctx.beginPath();
      ctx.arc(fx + dx, fy + dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.id === 'carrot') {
    ctx.beginPath();
    ctx.moveTo(fx - 9, fy - 12);
    ctx.lineTo(fx + 9, fy - 12);
    ctx.lineTo(fx, fy + 16);
    ctx.closePath();
    ctx.fill();
  } else if (crop.id === 'sunflower') {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(fx + Math.cos(a) * 15, fy + Math.sin(a) * 15, 7, 4, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#6b4a1f';
    ctx.beginPath();
    ctx.arc(fx, fy, 10, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.id === 'tomato') {
    for (const [dx, dy] of [[-9, -4], [9, -2], [0, 8]]) {
      ctx.beginPath();
      ctx.arc(fx + dx, fy + dy, 8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.id === 'pumpkin') {
    ctx.beginPath();
    ctx.ellipse(fx, fy + 2, 18, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 2;
    for (const dx of [-7, 0, 7]) {
      ctx.beginPath();
      ctx.moveTo(fx + dx, fy - 10);
      ctx.quadraticCurveTo(fx + dx * 1.2, fy + 2, fx + dx, fy + 14);
      ctx.stroke();
    }
  }
}

function drawPest(ctx, cx, cy, time) {
  const bob = Math.sin(time / 240 + cx) * 2;
  ctx.fillStyle = '#c22';
  ctx.beginPath();
  ctx.arc(cx, cy + bob, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = `900 15px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('!', cx, cy - 16 + bob);
  ctx.fillStyle = '#c22';
  ctx.font = `900 13px ${FONT}`;
  ctx.fillText('!', cx, cy - 16 + bob);
}

// ---- weather ----

function drawWeather(ctx, world, time) {
  const s = season(world);
  if (world.weather === 'sunny') {
    // Kept left of centre so the rays never sit on the header stats.
    const x = 500;
    const y = 38;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(time / 9000);
    ctx.strokeStyle = 'rgba(242,194,48,0.9)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 22, Math.sin(a) * 22);
      ctx.lineTo(Math.cos(a) * 30, Math.sin(a) * 30);
      ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = '#f2c230';
    ctx.beginPath();
    ctx.arc(x, y, 18, 0, Math.PI * 2);
    ctx.fill();
  } else if (world.weather === 'cloudy' || world.weather === 'rain') {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const [bx, by, sc] of [[440, 26, 1], [500, 44, 0.7]]) {
      const x = bx + Math.sin(time / 4000 + by) * 8;
      ctx.beginPath();
      ctx.ellipse(x, by, 30 * sc, 13 * sc, 0, 0, Math.PI * 2);
      ctx.ellipse(x - 18 * sc, by + 4, 18 * sc, 10 * sc, 0, 0, Math.PI * 2);
      ctx.ellipse(x + 18 * sc, by + 4, 18 * sc, 10 * sc, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (world.weather === 'rain') {
    ctx.strokeStyle = 'rgba(90,140,220,0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 26; i++) {
      const x = ((i * 53 + time / 9) % 760) + 10;
      const y = ((i * 97 + time / 5) % 540) + 70;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 5, y + 14);
      ctx.stroke();
    }
  }
}

// ---- main draw ----

export function render(ctx, world, time) {
  const s = season(world);
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.H);
  grad.addColorStop(0, s.skyTop);
  grad.addColorStop(1, s.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.W, VIEW.H);
  drawWeather(ctx, world, time);

  // Header.
  ctx.fillStyle = 'rgba(30,45,30,0.55)';
  rr(ctx, 0, 0, VIEW.W, HEADER.h, 0);
  ctx.fill();
  text(ctx, 'Verdant Acres', 24, 30, 26, '#fff', 800);
  text(ctx, '翠绿田园', 218, 31, 15, '#d8ecd0', 600);
  const stats = [
    `Day ${Math.min(world.day, TOTAL_DAYS)}/${TOTAL_DAYS}`,
    s.zh,
    world.weather === 'sunny' ? 'Sunny 晴' : world.weather === 'cloudy' ? 'Cloudy 多云' : 'Rain 雨',
    `Gold ${world.gold}g`,
    `Energy ${world.energy}/${12}`,
    `Score ${score(world)}`,
  ];
  text(ctx, stats.join('   ·   '), VIEW.W - 24, 30, 17, '#fff', 600, 'right');

  if (world.screen === 'title') {
    drawTitle(ctx, time);
    return;
  }

  // Garden.
  for (let i = 0; i < world.plots.length; i++) {
    const plot = world.plots[i];
    const r = plotRect(i);
    drawSoil(ctx, r, plot.moisture);
    if (plot.crop) {
      const crop = cropById(plot.crop);
      const stage = growthStage(plot);
      drawPlant(ctx, r.x + r.w / 2, r.y + r.h / 2 + 12, crop, stage, time);
      if (isReady(plot)) {
        ctx.strokeStyle = 'rgba(242,194,48,0.95)';
        ctx.lineWidth = 4;
        rr(ctx, r.x + 3, r.y + 3, r.w - 6, r.h - 6, 8);
        ctx.stroke();
        text(ctx, 'READY', r.x + r.w / 2, r.y + 16, 12, '#7a5200', 800, 'center');
      } else {
        const pct = Math.round((plot.progress / crop.days) * 100);
        text(ctx, `${crop.zh} ${pct}%`, r.x + r.w / 2, r.y + 16, 12, '#fff', 700, 'center');
      }
      if (plot.pest) drawPest(ctx, r.x + r.w - 18, r.y + 26, time);
      if (plot.fertilized) text(ctx, '★ fed', r.x + 10, r.y + r.h - 12, 11, '#ffe08a', 700);
    } else {
      text(ctx, '+', r.x + r.w / 2, r.y + r.h / 2, 30, 'rgba(255,255,255,0.5)', 300, 'center');
    }
  }

  // Tip bar.
  panel(ctx, TIP_BAR.x, TIP_BAR.y, TIP_BAR.w, TIP_BAR.h, 'rgba(255,255,255,0.92)');
  text(ctx, world.message, TIP_BAR.x + 14, TIP_BAR.y + TIP_BAR.h / 2 + 1, 15, '#3a2c1c', 600);

  // Goal bar: gold progress + day dots.
  panel(ctx, GOAL_BAR.x, GOAL_BAR.y, GOAL_BAR.w, GOAL_BAR.h, 'rgba(255,255,255,0.92)');
  text(ctx, `Goal: ${GOAL_GOLD} gold in ${TOTAL_DAYS} days`, GOAL_BAR.x + 14, GOAL_BAR.y + 20, 15, '#3a2c1c', 700);
  const barX = GOAL_BAR.x + 14;
  const barY = GOAL_BAR.y + 40;
  const barW = GOAL_BAR.w - 28;
  ctx.fillStyle = '#e3d9c2';
  rr(ctx, barX, barY, barW, 18, 9);
  ctx.fill();
  const fillW = Math.min(1, world.gold / GOAL_GOLD) * barW;
  ctx.fillStyle = world.gold >= GOAL_GOLD ? '#4da34d' : '#e8a13a';
  if (fillW > 0) {
    rr(ctx, barX, barY, Math.max(18, fillW), 18, 9);
    ctx.fill();
  }
  text(ctx, `${world.gold} / ${GOAL_GOLD}g`, barX + barW / 2, barY + 9, 13, '#6b4a1f', 800, 'center');
  for (let d = 1; d <= TOTAL_DAYS; d++) {
    const dx = GOAL_BAR.x + 14 + ((d - 1) / (TOTAL_DAYS - 1)) * (GOAL_BAR.w - 28);
    ctx.fillStyle = d < world.day ? '#4da34d' : d === world.day ? '#e8a13a' : '#cbbd9c';
    ctx.beginPath();
    ctx.arc(dx, GOAL_BAR.y + 76, d === world.day ? 7 : 5, 0, Math.PI * 2);
    ctx.fill();
  }

  drawPanel(ctx, world, time);

  if (world.screen === 'help') drawHelp(ctx);
  if (world.screen === 'win') drawEnd(ctx, world, true);
  if (world.screen === 'lose') drawEnd(ctx, world, false);

  // Floating feedback texts.
  if (world.fx) {
    for (const f of world.fx) {
      const age = (time - f.born) / 900;
      if (age >= 1) continue;
      ctx.globalAlpha = 1 - age;
      text(ctx, f.text, f.x, f.y - age * 34, 18, '#2c6e2c', 800, 'center');
      ctx.globalAlpha = 1;
    }
  }
}

function toolLabel(world, t) {
  if (t.kind === 'seed') {
    const crop = cropById(t.crop);
    return `${crop.zh} ${crop.name}`;
  }
  if (t.kind === 'water') return 'Water 浇水';
  if (t.kind === 'fertilizer') return 'Fertilizer 施肥';
  if (t.kind === 'spray') return 'Bug Spray 除虫';
  return 'Harvest 收获';
}

function toolSub(world, t) {
  if (t.kind === 'seed') {
    const crop = cropById(t.crop);
    const n = world.seeds[t.crop] || 0;
    return `have ${n} · ${crop.seed}g each`;
  }
  if (t.kind === 'water') return 'free · needs energy';
  if (t.kind === 'fertilizer') return `have ${world.fertilizer} · ${3}g each`;
  if (t.kind === 'spray') return `have ${world.spray} · ${2}g each`;
  return 'click a ripe crop';
}

function drawPanel(ctx, world, time) {
  panel(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h);
  text(ctx, 'Tools 工具  (keys 1–9)', PANEL.x + 14, PANEL.y + 22, 16, '#3a2c1c', 800);

  for (const t of TOOLS) {
    const r = toolRect(t.slot);
    const selected = world.selectedTool === (t.kind === 'seed' ? t.crop : t.kind);
    ctx.fillStyle = selected ? '#ffe9a8' : '#f4ecda';
    rr(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = selected ? '#e8a13a' : '#c9b896';
    ctx.lineWidth = selected ? 3 : 2;
    ctx.stroke();
    text(ctx, toolLabel(world, t), r.x + 10, r.y + 18, t.kind === 'seed' ? 13 : 14, '#3a2c1c', 700);
    text(ctx, toolSub(world, t), r.x + 10, r.y + 38, 12, '#7a6a4d', 600);
    // Buy "+" for seeds, fertilizer and spray.
    if (t.kind === 'seed' || t.kind === 'fertilizer' || t.kind === 'spray') {
      const key = t.kind === 'seed' ? t.crop : t.kind;
      const b = computeRects(world).buy[key];
      ctx.fillStyle = '#4da34d';
      ctx.beginPath();
      ctx.arc(b.x + b.w / 2, b.y + b.h / 2, 14, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, '+', b.x + b.w / 2, b.y + b.h / 2 + 1, 20, '#fff', 800, 'center');
    }
    text(ctx, t.key, r.x + r.w - 12, r.y + 14, 11, '#a08c62', 700, 'right');
  }

  // Basket.
  panel(ctx, BASKET_BOX.x, BASKET_BOX.y, BASKET_BOX.w, BASKET_BOX.h, '#fbf6e8');
  text(ctx, `Basket 菜篮  (${basketCount(world)} items)`, BASKET_BOX.x + 12, BASKET_BOX.y + 20, 15, '#3a2c1c', 800);
  const items = Object.keys(world.basket);
  if (items.length === 0) {
    text(ctx, 'Empty — harvest ripe crops to fill it.', BASKET_BOX.x + 12, BASKET_BOX.y + 52, 13, '#8a7a5c', 600);
  } else {
    const parts = items.map((id) => `${cropById(id).zh} ×${world.basket[id]}`);
    text(ctx, parts.join('   '), BASKET_BOX.x + 12, BASKET_BOX.y + 52, 14, '#3a2c1c', 600);
  }
  const sell = computeRects(world).sellAll;
  ctx.fillStyle = basketCount(world) > 0 ? '#4da34d' : '#b9ac8d';
  rr(ctx, sell.x, sell.y, sell.w, sell.h, 8);
  ctx.fill();
  text(ctx, `Sell All 卖出 ${basketValue(world)}g`, sell.x + sell.w / 2, sell.y + 17, 13, '#fff', 800, 'center');

  // Orders.
  panel(ctx, ORDERS_BOX.x, ORDERS_BOX.y, ORDERS_BOX.w, ORDERS_BOX.h, '#fbf6e8');
  text(ctx, 'Market Orders 市场订单  (pay 1.5×)', ORDERS_BOX.x + 12, ORDERS_BOX.y + 20, 15, '#3a2c1c', 800);
  world.orders.forEach((order, i) => {
    const r = computeRects(world).orders[i];
    const crop = cropById(order.crop);
    const have = world.basket[order.crop] || 0;
    const ready = have >= order.qty;
    ctx.fillStyle = ready ? '#e2f3d8' : '#f4ecda';
    rr(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.strokeStyle = ready ? '#4da34d' : '#c9b896';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, `${crop.zh} ${crop.name} ×${order.qty}`, r.x + 10, r.y + 19, 14, '#3a2c1c', 700);
    text(ctx, `have ${have}/${order.qty} · reward ${order.reward}g — ${ready ? 'click to deliver!' : 'need more'}`, r.x + 150, r.y + 19, 13, ready ? '#2c6e2c' : '#7a6a4d', 600);
  });

  // Buttons.
  const b = BUTTONS;
  ctx.fillStyle = world.over ? '#b9ac8d' : '#e8821e';
  rr(ctx, b.nextDay.x, b.nextDay.y, b.nextDay.w, b.nextDay.h, 10);
  ctx.fill();
  text(ctx, world.over ? 'Season Over' : 'Next Day →  (Space)', b.nextDay.x + b.nextDay.w / 2, b.nextDay.y + 27, 17, '#fff', 800, 'center');
  for (const [key, label] of [['help', 'Help ?'], ['sound', world.muted ? 'Muted' : 'Sound ♪']]) {
    const r = b[key];
    ctx.fillStyle = '#f4ecda';
    rr(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = '#c9b896';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, label, r.x + r.w / 2, r.y + 27, 15, '#3a2c1c', 700, 'center');
  }
}

function drawTitle(ctx, time) {
  ctx.fillStyle = 'rgba(20,35,20,0.45)';
  ctx.fillRect(0, 0, VIEW.W, VIEW.H);
  const cx = VIEW.W / 2;
  // A little garden strip behind the title.
  for (let i = 0; i < 6; i++) {
    const x = cx - 250 + i * 100;
    drawSoil(ctx, { x: x - 40, y: 150, w: 80, h: 80 }, 1);
    const crop = CROPS[i % CROPS.length];
    drawPlant(ctx, x, 196, crop, 2, time);
  }
  text(ctx, 'Verdant Acres', cx, 320, 64, '#fff', 800, 'center');
  text(ctx, '翠 绿 田 园', cx, 372, 26, '#ffe9a8', 700, 'center');
  text(ctx, 'Plant · Water · Harvest · Sell — earn 300 gold in 12 days across 4 seasons', cx, 420, 18, '#fff', 600, 'center');
  text(ctx, 'Rain waters for free · In-season crops sell for +50% · Market orders pay 1.5× · Winter grows half speed', cx, 448, 15, '#e8f3e0', 600, 'center');
  const pulse = 0.75 + Math.sin(time / 350) * 0.25;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#e8821e';
  rr(ctx, cx - 130, 512, 260, 64, 14);
  ctx.fill();
  ctx.globalAlpha = 1;
  text(ctx, 'Start Planting ▶', cx, 545, 22, '#fff', 800, 'center');
  text(ctx, 'Click the button or press Enter · Mouse + keyboard (1–9, Space, M, H)', cx, 606, 14, '#d8ecd0', 600, 'center');
}

function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(20,35,20,0.5)';
  ctx.fillRect(0, 0, VIEW.W, VIEW.H);
  const w = 620;
  const h = 470;
  const x = (VIEW.W - w) / 2;
  const y = 110;
  panel(ctx, x, y, w, h, '#fffdf4');
  text(ctx, 'How to Play 玩法', x + 24, y + 30, 22, '#3a2c1c', 800);
  const lines = [
    'Goal: earn 300 gold in 12 days (4 seasons × 3 days).',
    '1. Pick a seed (keys 1–5), click an empty bed to sow it.',
    '   Click + on a seed to buy more. Each sowing and watering costs 1 energy.',
    '2. Water (6) so the crop grows. Soil stays damp into the next day.',
    '   Rainy days water every bed for free!',
    '3. Fertilizer (7) speeds growth; bug spray (8) clears pests.',
    '4. Click a ripe golden bed (9 or any tool) to harvest into your basket.',
    '5. Sell All, or deliver market orders for 1.5× the price.',
    'In-season crops sell for +50%. Winter growth is half speed.',
    'Space = next day. M = mute. H = this help. Score = gold + harvests×10 + orders×25.',
  ];
  lines.forEach((line, i) => text(ctx, line, x + 24, y + 66 + i * 30, 15, '#3a2c1c', 600));
  const c = computeRects({ plots: [], orders: [] }).helpClose;
  ctx.fillStyle = '#e8821e';
  rr(ctx, c.x, c.y, c.w, c.h, 8);
  ctx.fill();
  text(ctx, '×', c.x + 20, c.y + 21, 22, '#fff', 800, 'center');
}

function drawEnd(ctx, world, won) {
  ctx.fillStyle = won ? 'rgba(30,70,30,0.55)' : 'rgba(50,30,20,0.55)';
  ctx.fillRect(0, 0, VIEW.W, VIEW.H);
  // An opaque card keeps the result text off the garden and the side panel.
  const card = { x: 290, y: 145, w: 700, h: 430 };
  panel(ctx, card.x, card.y, card.w, card.h, '#fffdf4');
  const cx = VIEW.W / 2;
  text(ctx, won ? '🏆 Harvest Festival!' : 'Season Over', cx, 208, 42, '#3a2c1c', 800, 'center');
  text(ctx, won ? '丰收节！你攒够了 300 金币，翠绿田园大获丰收！' : '12 天结束了，金币还差一点 — 再来一局吧！', cx, 256, 18, '#7a6a4d', 700, 'center');
  const rows = [
    `Gold 金币：${world.gold} / ${GOAL_GOLD}`,
    `Harvested 收获：${world.stats.harvested} crops`,
    `Orders completed 订单：${world.stats.ordersDone}`,
    `Final score 总分：${world.finalScore}  (gold + harvests×10 + orders×25)`,
  ];
  rows.forEach((row, i) => text(ctx, row, cx, 306 + i * 34, 18, '#3a2c1c', 600, 'center'));
  const again = computeRects(world).again;
  ctx.fillStyle = '#e8821e';
  rr(ctx, again.x, again.y, again.w, again.h, 14);
  ctx.fill();
  text(ctx, won ? 'Play Again 再来一局' : 'Try Again 再试一次', cx, again.y + 33, 20, '#fff', 800, 'center');
}
