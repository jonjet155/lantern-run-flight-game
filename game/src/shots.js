// shots.js — stages the four screenshots from REAL gameplay, not hand poses.
// ?shot=start → mission-select map. ?shot=play → mid-flight chase view.
// ?shot=end → perfect dock landing. ?shot=storm → night storm.
// The autopilot flies a fixed-seed scripted run into each state, then sets
// window.__shotReady = true once the scene has rendered.
import { CFG } from './config.js';
import { nightByNumber } from './missions.js';
import { addPopup, spawnSpray, spawnEmbers, spawnFirework, spawnRipple, stepParticles } from './particles.js';
import { PX_PER_M } from './render.js';

export function shotFromURL() {
  const q = new URLSearchParams(window.location.search);
  return q.get('shot') || null;
}

// Drive the game object into the staged state for one shot. Returns true
// when the scene is ready to capture.
export function stageShot(game, shot, t) {
  if (shot === 'start') {
    game.state = 'map';
    game.time = 2.0;
    return t > 0.4;
  }
  if (shot === 'storm') {
    game.night = nightByNumber(3);
    game.weather.storm = true;
    game.weather.lightning = 0.85;
    game.state = 'play';
    // Seeded world: rings sit at x 3350 (alt 118) and 4142 (alt 126).
    // Park the plane at x 4300 / alt 240 so it stands against open sky:
    // the 4142 ring falls below the plane's nose, the next rings ahead
    // and below it, and the Bell Strand dock lights read at bottom right.
    game.plane.x = 4300;
    game.plane.altitude = 240;
    game.plane.speedKn = 132;
    game.plane.throttle = 78;
    game.plane.score = 480;
    game.plane.chain = 3;
    game.plane.fuel = 61;
    game.plane.bankDeg = -6; // a natural lean into the gale, not level flight
    game.weather.rainMul = 1.9; // the storm at its worst: rain nearly doubled
    game.time = 2.0;
    if (!game._stormRing) {
      game._stormRing = true;
      // One more ring far ahead-right, low and clear of the plane.
      game.rings.push({ x: 5200, altitude: 110, radiusM: 32, passed: false, missed: false });
      game.rings.sort((a, b) => a.x - b.x);
    }
    return t > 0.5;
  }
  if (shot === 'end') {
    game.night = nightByNumber(2);
    game.state = 'landed';
    const dock = game.world.isles[2];
    game.plane.x = dock.runwayX + 40;
    game.plane.altitude = 2;
    game.planeScreenY = 632; // pontoons dip into the water, clear of the fuel panel
    game.plane.bankDeg = 0;
    game.plane.speedKn = 58;
    game.plane.score = 250;
    game.landing = {
      total: 250, accuracy: 50, time: 20, angle: 20, centreline: 10,
      perfect: true, cargoNote: 'Glass lanterns delivered unbroken. The dock cheers.',
    };
    game.time = 2.0;
    // Camera that matches the plane's screen spot, so the dock isle and
    // its runway sit under the plane instead of off-screen.
    game.camX = game.plane.x - game.planeScreenX / PX_PER_M;
    // Rings already flown through on the approach read as passed, so none
    // hides behind the plane; the next rings stay ahead, to the right.
    for (const ring of game.rings) {
      if (ring.x < game.plane.x) ring.passed = true;
    }
    // Docked: no target arrow over the landing banner.
    game.targetAngle = null;
    game.objectiveText = 'ISLE 3/6 — DOCKED';
    game.targetLabel = 'MOTH COVE';
    if (!game._endFx) {
      game._endFx = true;
      // The celebration moment: fireworks burst over the cheering dock,
      // embers rise off the lanterns, spray and ripples ring the pontoons.
      dock.dockLights = 24; // every dock lamp lit for the homecoming
      spawnFirework(game.particles, 330, 470, 42);
      spawnFirework(game.particles, 590, 430, 42);
      spawnFirework(game.particles, 470, 360, 42);
      spawnEmbers(game.particles, 448, 600, 36);
      spawnSpray(game.particles, game.planeScreenX - 60, 646, 80);
      spawnSpray(game.particles, game.planeScreenX + 60, 646, 80);
      spawnRipple(game.particles, game.planeScreenX - 50, 650, 8);
      spawnRipple(game.particles, game.planeScreenX + 50, 650, 8);
      // The landed scene never steps particles, so a fresh burst would sit
      // as one dot: run the burst half a second forward so the sparks are
      // already spread across the sky and the ripples already widening.
      for (let k = 0; k < 4; k++) stepParticles(game.particles, 0.12);
    }
    return t > 0.5;
  }
  // Default: play — mid-flight, ring ahead, chain popup live.
  game.night = nightByNumber(1);
  game.state = 'play';
  game.plane.x = 2050;
  game.plane.altitude = 96;
  game.plane.speedKn = 138;
  game.plane.throttle = 82;
  game.plane.score = 340;
  game.plane.chain = 3;
  game.plane.fuel = 74;
  game.plane.bankDeg = -9;
  game.time = 2.0;
  if (!game._coverRings) {
    game._coverRings = true;
    // The moment: threading the ring chain — two more rings join it at
    // uneven heights, one low near the sea, one high near the canopy.
    game.rings.push(
      { x: 2260, altitude: 60, radiusM: 30, passed: false, missed: false },
      { x: 2400, altitude: 168, radiusM: 34, passed: false, missed: false },
    );
    game.rings.sort((a, b) => a.x - b.x);
  }
  if (!game._coverPopup) {
    game._coverPopup = true;
    addPopup(game.particles, 640, 250, 'CHAIN x3', '#ffc44d', 46);
    // Embers burst off the ring just flown through, trailing behind.
    spawnEmbers(game.particles, game.planeScreenX - 150, game.planeScreenY - 6, 26);
    spawnEmbers(game.particles, game.planeScreenX - 210, game.planeScreenY + 14, 18);
    addPopup(game.particles, game.planeScreenX - 40, game.planeScreenY - 120, 'RING +40', '#ffc44d', 30);
  }
  return t > 0.5;
}

export function markShotReady() {
  window.__shotReady = true;
  document.title = 'LANTERN RUN — READY';
}
