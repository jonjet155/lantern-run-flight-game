// terrain.js — the Ember Isles: six lit islands, their docks and water runways.
// Positions come from the seeded RNG so the world is identical every run.
import { CFG, ISLE_NAMES } from './config.js';
import { mulberry32, range } from './random.js';

export function buildWorld(seed) {
  const rng = mulberry32(seed);
  const isles = ISLE_NAMES.map((name, i) => {
    const x = i * CFG.isleSpacingM + range(rng, -80, 80);
    return {
      index: i,
      name,
      x,
      widthM: range(rng, 420, 560),
      peakM: range(rng, 90, 190),
      // The lit water runway sits just offshore of each isle.
      runwayX: x + range(rng, 60, 140),
      runwayLengthM: CFG.runwayLengthM,
      dockLights: Math.floor(range(rng, 9, 16)),
      lighthouse: i === 0 || i === 5,
    };
  });
  return { seed, isles, routeLengthM: (ISLE_NAMES.length - 1) * CFG.isleSpacingM + 900 };
}

export function isleAt(world, x) {
  let best = null; let bestD = Infinity;
  for (const isle of world.isles) {
    const d = Math.abs(isle.x - x);
    if (d < bestD) { bestD = d; best = isle; }
  }
  return best;
}

// Distance in metres from the plane to the next isle's dock.
export function distanceToNextDock(world, x) {
  for (const isle of world.isles) {
    if (isle.runwayX > x + 40) return { isle, distM: Math.round(isle.runwayX - x) };
  }
  return { isle: world.isles[world.isles.length - 1], distM: 0 };
}
