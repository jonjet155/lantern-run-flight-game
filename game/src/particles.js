// particles.js — spray, embers, smoke, and the big score popups.
// A particle is {x, y, vx, vy, life, maxLife, size, color, kind}.
// A popup is {x, y, text, life, size, color} and floats up while fading.
export function makeParticles() {
  return { list: [], popups: [] };
}

export function spawnSpray(p, x, y, n) {
  for (let i = 0; i < n; i++) {
    p.list.push({
      x: x + (Math.random() - 0.5) * 60, y: y + (Math.random() - 0.5) * 24,
      vx: (Math.random() - 0.5) * 160, vy: -60 - Math.random() * 180,
      life: 0.7, maxLife: 0.7, size: 2 + Math.random() * 4,
      color: '#cfeeff', kind: 'spray',
    });
  }
}

export function spawnEmbers(p, x, y, n) {
  for (let i = 0; i < n; i++) {
    p.list.push({
      x: x + (Math.random() - 0.5) * 30, y: y + (Math.random() - 0.5) * 20,
      vx: (Math.random() - 0.5) * 40, vy: -20 - Math.random() * 50,
      life: 1.4, maxLife: 1.4, size: 1.5 + Math.random() * 2.5,
      color: Math.random() < 0.5 ? '#ffb52e' : '#ff7a2e', kind: 'ember',
    });
  }
}

export function spawnSmoke(p, x, y, n) {
  for (let i = 0; i < n; i++) {
    p.list.push({
      x, y, vx: (Math.random() - 0.5) * 30, vy: -30 - Math.random() * 40,
      life: 1.1, maxLife: 1.1, size: 6 + Math.random() * 10,
      color: 'rgba(120,120,130,0.5)', kind: 'smoke',
    });
  }
}

export function addPopup(p, x, y, text, color, size) {
  p.popups.push({ x, y, text, color: color || '#ffc44d', size: size || 44, life: 1.6, maxLife: 1.6 });
}

export function stepParticles(p, dt) {
  for (const pt of p.list) {
    pt.x += pt.vx * dt; pt.y += pt.vy * dt;
    pt.vy += (pt.kind === 'spray' ? 320 : 20) * dt;
    pt.life -= dt;
  }
  p.list = p.list.filter((pt) => pt.life > 0);
  for (const pop of p.popups) { pop.y -= 26 * dt; pop.life -= dt; }
  p.popups = p.popups.filter((pop) => pop.life > 0);
}
