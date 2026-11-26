// lanterns.js — the golden rings and the lantern canopy.
// Fly LOW under the canopy and thread the rings: each ring chains a boost.
// Fly HIGH above the mist and the rings thin out — and fuel burns faster.
import { CFG } from './config.js';
import { mulberry32, range } from './random.js';

export function buildRings(seed, world) {
  const rng = mulberry32(seed + 77);
  const rings = [];
  for (const isle of world.isles) {
    const count = 3 + Math.floor(rng() * 2);
    for (let k = 0; k < count; k++) {
      rings.push({
        x: isle.x - 420 + k * 260 + range(rng, -40, 40),
        altitude: range(rng, 55, CFG.canopyTopM - 10),
        radiusM: range(rng, 26, 40),
        passed: false,
        missed: false,
      });
    }
  }
  return rings.sort((a, b) => a.x - b.x);
}

// Check the plane against the next ring. Returns 'hit' | 'miss' | null.
export function checkRing(plane, rings) {
  for (const ring of rings) {
    if (ring.passed || ring.missed) continue;
    if (plane.x < ring.x - 30) return null; // not there yet
    if (plane.x > ring.x + 30) {
      ring.missed = true;
      return 'miss';
    }
    const dy = Math.abs(plane.altitude - ring.altitude);
    if (dy <= ring.radiusM) { ring.passed = true; return 'hit'; }
    return null;
  }
  return null;
}

export function ringsAhead(rings, x, n) {
  return rings.filter((r) => !r.passed && !r.missed && r.x > x).slice(0, n);
}
