// weather.js — storm nights: rain, lightning, crosswind gusts.
// Clear nights return calm air; storm nights push the plane around on a timer.
import { CFG } from './config.js';
import { mulberry32, range } from './random.js';

export function makeWeather(seed, storm) {
  const rng = mulberry32(seed + 913);
  return {
    storm,
    time: 0,
    gust: 0,            // current vertical gust, m/s
    nextGustIn: range(rng, 1.5, 3.5),
    gustLeft: 0,
    lightning: 0,       // 0..1 flash brightness, decays fast
    nextBoltIn: storm ? range(rng, 4, 9) : Infinity,
    rainSeed: Math.floor(rng() * 1e9),
  };
}

export function stepWeather(w, dt, rngState) {
  w.time += dt;
  if (!w.storm) { w.gust = 0; w.lightning = Math.max(0, w.lightning - dt * 4); return w; }
  w.nextGustIn -= dt;
  if (w.nextGustIn <= 0) {
    w.gust = range(rngState, -CFG.gustMax, CFG.gustMax);
    w.gustLeft = range(rngState, 0.7, 1.6);
    w.nextGustIn = range(rngState, 2.2, 5.0);
  }
  if (w.gustLeft > 0) {
    w.gustLeft -= dt;
    if (w.gustLeft <= 0) w.gust = 0;
  }
  w.nextBoltIn -= dt;
  if (w.nextBoltIn <= 0) {
    w.lightning = 1;
    w.nextBoltIn = range(rngState, 5, 11);
  }
  w.lightning = Math.max(0, w.lightning - dt * 2.2);
  return w;
}

export function rainDropsFor(w, width, height, t) {
  if (!w.storm) return [];
  const drops = [];
  const rng = mulberry32(w.rainSeed + Math.floor(t * 8));
  const count = Math.floor(CFG.rainDrops * (w.rainMul || 1));
  for (let i = 0; i < count; i++) {
    drops.push({ x: rng() * width, y: rng() * height, len: 14 + rng() * 18, slant: 10 + rng() * 18, speed: 620 + rng() * 260 });
  }
  return drops;
}
