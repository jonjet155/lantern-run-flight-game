// shots.js — stages the four screenshots from REAL gameplay, not hand poses.
// ?shot=start → mission-select map. ?shot=play → mid-flight chase view.
// ?shot=end → perfect dock landing. ?shot=storm → night storm.
// The autopilot flies a fixed-seed scripted run into each state, then sets
// window.__shotReady = true once the scene has rendered.
import { CFG } from './config.js';
import { nightByNumber } from './missions.js';
import { addPopup, spawnSpray, spawnEmbers } from './particles.js';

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
    game.plane.x = 2900;
    game.plane.altitude = 120;
    game.plane.speedKn = 132;
    game.plane.throttle = 78;
    game.plane.score = 480;
    game.plane.chain = 3;
    game.plane.fuel = 61;
    game.time = 2.0;
    return t > 0.5;
  }
  if (shot === 'end') {
    game.night = nightByNumber(2);
    game.state = 'landed';
    const dock = game.world.isles[2];
    game.plane.x = dock.runwayX + 40;
    game.plane.altitude = 2;
    game.planeScreenY = 638; // on the water: hides the bank gauge (it would hit the fuel panel)
    game.plane.speedKn = 58;
    game.plane.score = 250;
    game.landing = {
      total: 250, accuracy: 50, time: 20, angle: 20, centreline: 10,
      perfect: true, cargoNote: 'Glass lanterns delivered unbroken. The dock cheers.',
    };
    game.time = 2.0;
    // The landed overlay already says PERFECT LANDING: no second popup
    // on top of it. Keep the spray and embers, fix the stale objective.
    game.objectiveText = 'ISLE 3/6 — DOCKED';
    game.targetLabel = 'MOTH COVE';
    if (!game._endFx) {
      game._endFx = true;
      spawnSpray(game.particles, game.planeScreenX, 644, 60);
      spawnEmbers(game.particles, game.planeScreenX, game.planeScreenY, 24);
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
  if (!game._coverPopup) {
    game._coverPopup = true;
    addPopup(game.particles, 640, 250, 'CHAIN x3', '#ffc44d', 46);
  }
  return t > 0.5;
}

export function markShotReady() {
  window.__shotReady = true;
  document.title = 'LANTERN RUN — READY';
}
