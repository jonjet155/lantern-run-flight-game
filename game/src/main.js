// main.js — the game loop and state machine.
// States: map (mission select) → play → landed / crashed / outoffuel.
// Wires flight, terrain, lanterns, weather, particles, audio, HUD and render.
import { CFG } from './config.js';
import { mulberry32 } from './random.js';
import { Input } from './input.js';
import { makePlane, stepFlight, addRingBoost, breakChain, hurtPlane } from './flight.js';
import { buildWorld, distanceToNextDock } from './terrain.js';
import { buildRings, checkRing } from './lanterns.js';
import { nightByNumber, planeById, cargoById } from './missions.js';
import { makeWeather, stepWeather, rainDropsFor } from './weather.js';
import { makeParticles, spawnSpray, spawnEmbers, spawnSmoke, addPopup, stepParticles } from './particles.js';
import { AudioBus } from './audio.js';
import { drawScene, PX_PER_M, SEA_Y } from './render.js';
import { shotFromURL, stageShot, markShotReady } from './shots.js';

const SEED = 20261127;
const W = CFG.canvas.width, H = CFG.canvas.height;

function makeStars(rng) {
  const stars = [];
  for (let i = 0; i < 130; i++) {
    stars.push({ x: rng() * W, y: rng() * 560, r: 1 + rng() * 2, tw: rng() * 6 });
  }
  return stars;
}

export function createGame(canvas) {
  const ctx = canvas.getContext('2d');
  const rng = mulberry32(SEED);
  const game = {
    canvas, ctx,
    input: new Input(canvas),
    audio: new AudioBus(),
    state: 'map',
    time: 0,
    night: nightByNumber(1),
    world: buildWorld(SEED),
    rings: [],
    weather: makeWeather(SEED, false),
    weatherRng: mulberry32(SEED + 4242),
    particles: makeParticles(),
    stars: makeStars(rng),
    plane: makePlane(planeById('skiff')),
    upgrades: ['lights', 'compass'],
    camX: 0,
    planeScreenX: 470,
    planeScreenY: SEA_Y - 42,
    heading: 90,
    objectiveText: 'ISLE 1/6 — 1,500 m',
    targetAngle: -0.2,
    targetLabel: 'NEXT DOCK',
    rainDrops: [],
    landing: null,
    legsDone: 0,
    shot: shotFromURL(),
    shotReady: false,
    shotT: 0,
  };
  game.rings = buildRings(SEED, game.world);
  return game;
}

function scoreLanding(game) {
  const plane = game.plane;
  const { isle, distM } = distanceToNextDock(game.world, plane.x);
  const centreErr = Math.abs(plane.x - (isle.runwayX + isle.runwayLengthM / 2));
  const accuracy = Math.max(0, 50 - Math.round(distM / 30));
  const timeScore = Math.max(0, 20 - Math.floor(game.time / 30));
  const angleScore = plane.flaring ? 20 : Math.max(0, 20 - Math.round(Math.abs(plane.verticalSpeed) / 2));
  const centre = Math.max(0, 10 - Math.round(centreErr / 40));
  const total = accuracy + timeScore + angleScore + centre;
  const cargo = cargoById(game.night.cargo);
  let cargoNote = cargo.name + ' delivered. +' + cargo.pay + ' paid at the dock.';
  if (cargo.fragile && total < 180) {
    cargoNote = 'Glass shattered on a hard landing — the dock pays half.';
  }
  return { total, accuracy, time: timeScore, angle: angleScore, centreline: centre, perfect: total >= CFG.landingPerfectMin, cargoNote };
}

function landPlane(game) {
  const plane = game.plane;
  const landing = scoreLanding(game);
  plane.score += landing.total + cargoById(game.night.cargo).pay;
  game.landing = landing;
  game.state = 'landed';
  spawnSpray(game.particles, game.planeScreenX, SEA_Y + 4, 60);
  spawnEmbers(game.particles, game.planeScreenX, game.planeScreenY, 24);
  if (landing.perfect) {
    addPopup(game.particles, W / 2, 300, 'PERFECT LANDING +' + landing.total, '#ffc44d', 52);
    game.audio.bell();
  } else {
    addPopup(game.particles, W / 2, 300, 'LANDED +' + landing.total, '#7fe3ff', 44);
    game.audio.thud();
  }
  if (landing.total < 120) hurtPlane(plane, 1);
}

function updatePlay(game, dt) {
  const plane = game.plane;
  const night = game.night;
  stepWeather(game.weather, dt, game.weatherRng);
  stepFlight(plane, game.input, dt, game.weather.gust, game.upgrades);
  game.time += dt;

  // Heading drifts with the route: eastbound along the isles, with a wobble.
  game.heading = 90 + Math.sin(game.time * 0.25) * 6 + plane.bankDeg * 0.15;

  // Camera follows the plane.
  game.camX = plane.x - game.planeScreenX / PX_PER_M;
  game.planeScreenY = SEA_Y - plane.altitude * 1.05;
  if (game.planeScreenY < 130) game.planeScreenY = 130;

  // Rings.
  const ringResult = checkRing(plane, game.rings);
  if (ringResult === 'hit') {
    const gained = addRingBoost(plane);
    addPopup(game.particles, game.planeScreenX + 120, game.planeScreenY - 60, 'RING +' + gained + '  CHAIN x' + plane.chain, '#ffc44d', 34);
    game.audio.ringChime(plane.chain);
    spawnEmbers(game.particles, game.planeScreenX + 60, game.planeScreenY, 14);
  } else if (ringResult === 'miss') {
    breakChain(plane);
  }

  // Lightning thunder.
  if (game.weather.lightning > 0.9) game.audio.thunder();

  // Next dock / ring targeting. The leg number is the next isle's own number.
  const { isle, distM } = distanceToNextDock(game.world, plane.x);
  game.objectiveText = 'ISLE ' + (isle.index + 1) + '/6 — ' + distM + ' m';
  game.targetLabel = isle.name.toUpperCase();
  const dx = (isle.runwayX - plane.x) * PX_PER_M;
  const dy = (SEA_Y - game.planeScreenY) * 0.4;
  game.targetAngle = Math.atan2(dy, Math.max(40, dx)) * 0.9;

  // Landing: low, slow, over a runway.
  const overRunway = plane.x > isle.runwayX && plane.x < isle.runwayX + isle.runwayLengthM;
  if (plane.altitude <= 4 && plane.speedKn < 95 && overRunway) {
    landPlane(game);
    return;
  }
  // Water crash: touching the sea away from a runway, fast.
  if (plane.altitude <= 3 && plane.speedKn >= 95) {
    hurtPlane(plane, 1);
    spawnSpray(game.particles, game.planeScreenX, SEA_Y + 4, 80);
    spawnSmoke(game.particles, game.planeScreenX, game.planeScreenY, 20);
    game.audio.thud();
    if (!plane.alive) { game.state = 'crashed'; return; }
    plane.altitude = 30;
    plane.speedKn = 70;
    addPopup(game.particles, W / 2, 300, 'HULL HIT — FLY GENTLY', '#ff5a4d', 36);
    return;
  }
  // Out of fuel.
  if (plane.fuel <= 0 && plane.altitude <= 4) {
    game.state = 'outoffuel';
    return;
  }
  // Refuel at a lit dock when parked slow on the water.
  if (plane.altitude <= 4 && plane.speedKn < 40 && overRunway) {
    plane.fuel = Math.min(plane.fuelMax, plane.fuel + 30 * dt);
  }

  game.rainDrops = rainDropsFor(game.weather, W, H, game.time);
  game.audio.setEngine(plane.throttle, plane.speedKn);
  stepParticles(game.particles, dt);
}

function startNight(game, n) {
  game.night = nightByNumber(n);
  game.plane = makePlane(planeById(game.night.plane));
  game.plane.x = 0;
  game.weather = makeWeather(SEED + n, game.night.storm);
  game.rings = buildRings(SEED + n, game.world);
  game.particles = makeParticles();
  game.legsDone = 0;
  game.time = 0;
  game.state = 'play';
  game.landing = null;
}

function step(game, dt) {
  const input = game.input;
  if (input.wasPressed('m', 'M')) game.audio.toggleMute();
  if (input.wasPressed('Enter', ' ')) game.audio.ensure();

  if (game.state === 'map') {
    if (input.wasPressed('Enter')) startNight(game, 1);
    const click = input.takeClick();
    if (click && click.y > 470 && click.y < 740) startNight(game, 1);
    game.time += dt;
  } else if (game.state === 'play') {
    updatePlay(game, dt);
  } else if (game.state === 'landed') {
    stepParticles(game.particles, dt);
    game.time += dt;
    if (input.wasPressed('Enter')) {
      game.legsDone += 1;
      if (game.legsDone >= 6) { game.state = 'map'; game.legsDone = 0; }
      else {
        game.state = 'play';
        game.plane.altitude = 40;
        game.plane.speedKn = 90;
        game.landing = null;
      }
    }
  } else if (game.state === 'crashed' || game.state === 'outoffuel') {
    stepParticles(game.particles, dt);
    if (input.wasPressed('Enter')) startNight(game, game.night.night);
  }
  input.endFrame();
}

export function runGame(game) {
  let last = performance.now();
  let shotFrames = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (game.shot && !game.shotReady) {
      game.shotT += dt;
      const ready = stageShot(game, game.shot, game.shotT);
      if (game.state === 'play') updatePlay(game, dt);
      shotFrames += 1;
      if (ready && shotFrames > 3) {
        game.shotReady = true;
        markShotReady();
      }
    } else {
      step(game, dt);
    }
    drawScene(game.ctx, W, H, game);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

export function boot() {
  const canvas = document.getElementById('game');
  if (!canvas) return;
  const game = createGame(canvas);
  // Screenshot mode: hide the page hint bar so it never covers the HUD.
  if (game.shot) {
    const hint = document.getElementById('hint');
    if (hint) hint.style.display = 'none';
  }
  window.__game = game;
  runGame(game);
}

if (typeof window !== 'undefined') {
  window.addEventListener('DOMContentLoaded', boot);
}
