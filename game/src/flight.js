// flight.js — the plane itself: throttle, climb, bank, fuel burn, damage.
// Pure state + one step function; nothing here draws. render.js draws the plane.
import { CFG } from './config.js';

export function makePlane(planeDef) {
  return {
    def: planeDef,
    // World position: x in metres along the route, altitude in metres above the sea.
    x: 0, altitude: 42,
    speedKn: planeDef.speed * 0.7,
    throttle: 62,           // %
    bankDeg: 0,             // -30..30, drawn as wing tilt
    verticalSpeed: 0,
    fuel: planeDef.fuel,
    fuelMax: planeDef.fuel,
    damage: 0,              // hearts lost
    damageMax: CFG.damageMax,
    boostSeconds: 0,        // lantern-ring boost remaining
    chain: 0,               // consecutive rings without a miss
    score: 0,
    flaring: false,
    alive: true,
  };
}

// One physics step. dt in seconds. windMs is the storm gust this frame.
export function stepFlight(plane, input, dt, windMs, upgrades) {
  if (!plane.alive) return;
  const has = (id) => upgrades.includes(id);

  if (input.held('ArrowRight', 'd', 'D')) plane.throttle = Math.min(100, plane.throttle + CFG.throttleStep * dt);
  if (input.held('ArrowLeft', 'a', 'A')) plane.throttle = Math.max(0, plane.throttle - CFG.throttleStep * dt);
  plane.flaring = input.held(' ', 'Spacebar');

  const climbIn = input.held('ArrowUp', 'w', 'W') ? 1 : 0;
  const diveIn = input.held('ArrowDown', 's', 'S') ? 1 : 0;
  const handling = plane.def.handling;
  const targetVs = (climbIn * CFG.climbRate - diveIn * CFG.descendRate) * handling;
  plane.verticalSpeed += (targetVs - plane.verticalSpeed) * Math.min(1, dt * 3.2);

  // Storm gusts shove the plane; Storm Wings halve the shove.
  const gust = windMs * (has('wings') ? 0.5 : 1);
  plane.verticalSpeed += gust * dt;
  plane.altitude = Math.max(2, plane.altitude + plane.verticalSpeed * dt);

  // Speed follows throttle, with ring boost and storm-sail help.
  let top = CFG.speedMinKn + (CFG.speedMaxKn - CFG.speedMinKn) * (plane.throttle / 100);
  top *= plane.def.speed / 120;
  if (has('prop')) top += 15;
  if (plane.boostSeconds > 0) { top += CFG.ringBoostKn; plane.boostSeconds -= dt; }
  const flareDrag = plane.flaring ? 0.72 : 1;
  plane.speedKn += (top * flareDrag - plane.speedKn) * Math.min(1, dt * 1.4);
  plane.x += (plane.speedKn * 0.514444) * dt;

  // Bank follows vertical speed: climbing banks up, diving banks down.
  const targetBank = Math.max(-28, Math.min(28, plane.verticalSpeed * 0.55));
  plane.bankDeg += (targetBank - plane.bankDeg) * Math.min(1, dt * 4);

  // Fuel: cheap low under the canopy, dear above the mist line.
  const aboveMist = plane.altitude > CFG.mistLineM;
  let burn = plane.boostSeconds > 0 ? CFG.fuelBurnBoost : CFG.fuelBurnCruise;
  if (aboveMist) burn = CFG.fuelBurnHighAlt;
  burn *= 0.4 + (plane.throttle / 100);
  plane.fuel = Math.max(0, plane.fuel - burn * dt);
  if (plane.fuel <= 0) { plane.speedKn = Math.max(CFG.speedMinKn * 0.5, plane.speedKn - 30 * dt); }
}

export function addRingBoost(plane) {
  plane.chain += 1;
  plane.boostSeconds = CFG.ringBoostSeconds;
  const gained = 40 * plane.chain;
  plane.score += gained;
  return gained;
}

export function breakChain(plane) {
  plane.chain = 0;
}

export function hurtPlane(plane, hearts) {
  plane.damage = Math.min(plane.damageMax, plane.damage + hearts);
  if (plane.damage >= plane.damageMax) plane.alive = false;
  return plane.alive;
}
