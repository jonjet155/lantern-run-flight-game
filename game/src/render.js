// render.js — draws the whole scene: sky, sea, islands, rings, the plane.
// Side-view chase: the plane sits at a fixed screen spot and the world
// scrolls past it. One scale for the world, one for altitude.
import { PALETTE, PLANES, UPGRADES, ISLE_NAMES } from './config.js';
import { drawHUD } from './hud.js';

export const PX_PER_M = 0.55;
export const ALT_PX = 1.05;
export const SEA_Y = 640;

// Deterministic 0..1 hash: stable per index, so varied lanterns, ripples
// and coastlines never flicker between frames.
function hash(n) {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
}

export function worldToScreenX(camX, wx) {
  return (wx - camX) * PX_PER_M;
}

export function altToScreenY(alt) {
  return SEA_Y - alt * ALT_PX;
}

function drawSky(ctx, W, H, s, skipMist) {
  const g = ctx.createLinearGradient(0, 0, 0, SEA_Y);
  g.addColorStop(0, PALETTE.skyTop);
  g.addColorStop(0.55, PALETTE.skyMid);
  g.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, SEA_Y + 2);
  // Stars.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const st of s.stars) {
    ctx.globalAlpha = 0.35 + 0.5 * Math.abs(Math.sin(s.time * 0.7 + st.tw));
    ctx.fillRect(st.x, st.y, st.r, st.r);
  }
  ctx.globalAlpha = 1;
  // Moon with halo.
  const mx = W - 190, my = 110;
  const halo = ctx.createRadialGradient(mx, my, 10, mx, my, 90);
  halo.addColorStop(0, 'rgba(255,233,168,0.5)');
  halo.addColorStop(1, 'rgba(255,233,168,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(mx - 90, my - 90, 180, 180);
  ctx.fillStyle = PALETTE.moon;
  ctx.beginPath(); ctx.arc(mx, my, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(200,180,120,0.5)';
  ctx.beginPath(); ctx.arc(mx - 10, my - 6, 7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(mx + 12, my + 10, 5, 0, Math.PI * 2); ctx.fill();
  // Lantern canopy: three strings of festival lanterns, each sagging in a
  // natural catenary between its mooring posts, so the band between the HUD
  // and the mist line is never empty. No two lanterns alike: size, hang
  // length and brightness all vary, and a few burn dim while a few flare.
  const strings = [
    { baseY: 168, sag: 16, dim: 0.75, r: 4.5 },
    { baseY: 238, sag: 20, dim: 0.9, r: 5 },
    { baseY: 306, sag: 15, dim: 1, r: 5.5 },
  ];
  for (let si = 0; si < strings.length; si++) {
    const st = strings[si];
    const span = 300; // mooring posts every 300 px
    ctx.strokeStyle = 'rgba(60,44,20,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 8) {
      const t = (x % span) / span;
      const y = st.baseY + Math.sin(t * Math.PI) * st.sag + Math.sin(x * 0.008 + si * 2.1) * 3;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    // Lanterns hang off the string at uneven intervals, swaying gently.
    for (let k = 0; k < 26; k++) {
      const lx = 18 + k * 49 + hash(k * 3 + si * 17) * 22;
      if (lx > W - 8) break;
      const t = (lx % span) / span;
      const ly = st.baseY + Math.sin(t * Math.PI) * st.sag + Math.sin(lx * 0.008 + si * 2.1) * 3;
      const hang = 6 + hash(k * 7 + si) * 7;
      const lr = st.r * (0.7 + hash(k * 11 + si * 5) * 0.6);
      const bright = (0.45 + hash(k * 13 + si * 3) * 0.55) * st.dim;
      const sway = Math.sin(s.time * 0.8 + k * 1.7 + si) * 1.5;
      ctx.fillStyle = 'rgba(255,181,46,' + (0.16 * bright).toFixed(2) + ')';
      ctx.beginPath(); ctx.arc(lx + sway, ly + hang, lr * 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = hash(k * 5 + si) < 0.6
        ? 'rgba(255,181,46,' + bright.toFixed(2) + ')'
        : 'rgba(255,122,46,' + bright.toFixed(2) + ')';
      ctx.beginPath(); ctx.arc(lx + sway, ly + hang, lr, 0, Math.PI * 2); ctx.fill();
    }
  }
  // A few free lanterns drifting up through the night, each at its own
  // height and glow — the festival lets them go all evening.
  for (let k = 0; k < 7; k++) {
    const fx = 90 + hash(k * 23) * 1100;
    const fy = 150 + hash(k * 29) * 260 - ((s.time * 6 + k * 40) % 60);
    const fr = 3 + hash(k * 31) * 3.5;
    const fa = 0.35 + hash(k * 37) * 0.5;
    ctx.fillStyle = 'rgba(255,181,46,' + (0.15 * fa).toFixed(2) + ')';
    ctx.beginPath(); ctx.arc(fx, fy, fr * 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,' + (150 + Math.floor(hash(k * 41) * 60)) + ',46,' + fa.toFixed(2) + ')';
    ctx.beginPath(); ctx.arc(fx, fy, fr, 0, Math.PI * 2); ctx.fill();
  }
  // Thin cloud wisps, barely lit from below by the festival.
  ctx.fillStyle = 'rgba(150,180,230,0.05)';
  for (let k = 0; k < 3; k++) {
    const cx = ((hash(k * 53) * 900 + s.time * 4) % (W + 300)) - 150;
    const cy = 120 + k * 70 + hash(k * 59) * 40;
    ctx.beginPath(); ctx.ellipse(cx, cy, 170 + hash(k * 61) * 120, 12 + hash(k * 67) * 8, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Mist band: the line between lantern light and the cold high air.
  if (!skipMist) {
    const mistY = altToScreenY(260);
    ctx.fillStyle = 'rgba(160,190,230,0.10)';
    ctx.fillRect(0, mistY - 26, W, 52);
    ctx.strokeStyle = 'rgba(200,220,255,0.35)';
    ctx.setLineDash([10, 8]);
    ctx.beginPath(); ctx.moveTo(0, mistY); ctx.lineTo(W, mistY); ctx.stroke();
    ctx.setLineDash([]);
    // Dark backing so no star reads as punctuation inside the label.
    ctx.fillStyle = 'rgba(4,10,24,0.88)';
    ctx.fillRect(16, mistY - 58, 560, 28);
    ctx.fillStyle = 'rgba(235,244,255,1)';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText('MIST LINE 260 M — LANTERN LIGHT ENDS HERE', 24, mistY - 34);
  }
}

function drawSea(ctx, W, H, s) {
  const g = ctx.createLinearGradient(0, SEA_Y, 0, H);
  g.addColorStop(0, PALETTE.seaGlow);
  g.addColorStop(1, PALETTE.seaDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, SEA_Y, W, H - SEA_Y);
  // Moon road on the water.
  ctx.fillStyle = 'rgba(255,233,168,0.10)';
  for (let i = 0; i < 8; i++) {
    const y = SEA_Y + 12 + i * 18;
    const w = 60 + i * 26;
    ctx.fillRect(W - 190 - w / 2 + ((s.time * 12 + i * 7) % 30) - 15, y, w, 5);
  }
  // Wave sparkle — irregular: dashes of uneven length and brightness,
  // drifting at different speeds like real ripples.
  for (let i = 0; i < 55; i++) {
    const speed = 12 + hash(i * 3) * 40;
    const x = ((hash(i * 7) * (W + 80) + s.time * speed) % (W + 80)) - 40;
    const y = SEA_Y + 12 + hash(i * 11) * 132;
    const len = 7 + hash(i * 13) * 20;
    ctx.fillStyle = 'rgba(127,227,255,' + (0.08 + hash(i * 17) * 0.22).toFixed(2) + ')';
    ctx.fillRect(x, y, len, 2);
  }
  // Slow ripple rings where the water catches the moon.
  ctx.strokeStyle = 'rgba(127,227,255,0.10)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 6; i++) {
    const rx = hash(i * 19) * W;
    const ry = SEA_Y + 30 + hash(i * 23) * 110;
    const rr = 14 + ((s.time * 9 + i * 37) % 46);
    ctx.beginPath(); ctx.ellipse(rx, ry, rr, rr * 0.28, 0, 0, Math.PI * 2); ctx.stroke();
  }
  // A little fishing boat, lantern at the mast, riding low on the swell.
  const bobAmp = s.weather.storm ? 6 : 3;
  const bx = 980, bob = Math.sin(s.time * 1.1) * bobAmp;
  const by = SEA_Y + 52 + bob;
  ctx.fillStyle = 'rgba(255,181,46,0.20)';
  ctx.beginPath(); ctx.arc(bx, by - 26, 22, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#0a1420';
  ctx.beginPath();
  ctx.moveTo(bx - 34, by); ctx.lineTo(bx + 34, by); ctx.lineTo(bx + 24, by + 10); ctx.lineTo(bx - 24, by + 10);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#0a1420';
  ctx.fillRect(bx - 1, by - 30, 2, 30);
  ctx.fillStyle = PALETTE.lanternGold;
  ctx.beginPath(); ctx.arc(bx, by - 32, 4, 0, Math.PI * 2); ctx.fill();
  // Its lantern light shivers on the water below.
  ctx.fillStyle = 'rgba(255,181,46,0.16)';
  for (let i = 0; i < 3; i++) {
    ctx.fillRect(bx - 14 + hash(i * 3) * 20, by + 14 + i * 9, 26 - i * 6, 2.5);
  }
  // Storm nights: white crests break along the surface, never in a row.
  if (s.weather.storm) {
    ctx.strokeStyle = 'rgba(220,240,255,0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 12; i++) {
      const cx = hash(i * 29) * W;
      const cy = SEA_Y + 6 + hash(i * 31) * 26;
      const cw = 18 + hash(i * 37) * 34;
      const ch = 3 + hash(i * 41) * 5;
      ctx.beginPath(); ctx.ellipse(cx, cy, cw, ch, 0, Math.PI, 0); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(220,240,255,0.5)';
    for (let i = 0; i < 24; i++) {
      const sx = hash(i * 43) * W;
      const sy = SEA_Y + 4 + hash(i * 47) * 30;
      ctx.fillRect(sx, sy, 2 + hash(i * 53) * 3, 2);
    }
  }
}

function drawIsle(ctx, s, isle) {
  const x = worldToScreenX(s.camX, isle.x);
  const w = isle.widthM * PX_PER_M;
  if (x + w < -50 || x - w > 1330) return;
  const peakY = SEA_Y - isle.peakM * ALT_PX * 0.55;
  // Silhouette — an organic ridge, never symmetric: seeded bumps make the
  // peak wander and the slopes uneven, like a real island.
  const peakH = isle.peakM * ALT_PX * 0.55;
  ctx.fillStyle = PALETTE.island;
  ctx.beginPath();
  ctx.moveTo(x - w, SEA_Y);
  const steps = 12;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const ridge = Math.sin(t * Math.PI);
    const bump = 0.55 + hash(isle.index * 31 + i * 7) * 0.55;
    const lean = 1 - 0.25 * Math.abs(t - (0.35 + hash(isle.index * 13) * 0.3));
    const y = SEA_Y - peakH * ridge * bump * lean;
    ctx.lineTo(x - w + t * 2 * w, y);
  }
  ctx.lineTo(x + w, SEA_Y);
  ctx.closePath(); ctx.fill();
  // Warm windows / dock lights.
  const glow = ctx.createRadialGradient(x, SEA_Y - 26, 4, x, SEA_Y - 26, 110);
  glow.addColorStop(0, 'rgba(255,181,46,0.7)');
  glow.addColorStop(1, 'rgba(255,181,46,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 110, SEA_Y - 136, 220, 220);
  for (let i = 0; i < isle.dockLights; i++) {
    const lx = x - w * 0.45 + (i / Math.max(1, isle.dockLights - 1)) * w * 0.9;
    const ly = SEA_Y - 8 - ((i * 37) % 46) - hash(i * 7 + isle.index) * 10;
    const lr = 3 + hash(i * 3 + isle.index * 11) * 2.5;
    ctx.globalAlpha = 0.55 + hash(i * 5 + isle.index) * 0.45;
    ctx.fillStyle = i % 3 === 0 ? PALETTE.lanternWarm : PALETTE.lanternGold;
    ctx.beginPath(); ctx.arc(lx, ly, lr, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  // Lighthouse on the end isles.
  if (isle.lighthouse) {
    ctx.fillStyle = '#f4f1e4';
    ctx.fillRect(x - 4, peakY - 6, 8, 44);
    ctx.fillStyle = PALETTE.lanternGold;
    ctx.beginPath(); ctx.arc(x, peakY - 10, 6, 0, Math.PI * 2); ctx.fill();
    const sweep = Math.sin(s.time * 0.9) * 0.5 + 0.5;
    ctx.fillStyle = 'rgba(255,233,168,' + (0.10 + sweep * 0.12) + ')';
    ctx.beginPath();
    ctx.moveTo(x, peakY - 10);
    ctx.lineTo(x + 260, peakY - 60);
    ctx.lineTo(x + 260, peakY + 20);
    ctx.closePath(); ctx.fill();
  }
  // Name.
  ctx.fillStyle = 'rgba(244,241,228,0.9)';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(isle.name.toUpperCase(), x, SEA_Y + 26);
  ctx.textAlign = 'left';
  // Lit water runway.
  const rx = worldToScreenX(s.camX, isle.runwayX);
  const rw = isle.runwayLengthM * PX_PER_M;
  if (rx + rw > 0 && rx < 1280) {
    ctx.fillStyle = 'rgba(127,227,255,0.45)';
    ctx.fillRect(rx, SEA_Y + 2, rw, 14);
    ctx.fillStyle = PALETTE.runwayGlow;
    for (let i = 0; i <= 6; i++) {
      ctx.beginPath();
      ctx.arc(rx + (i / 6) * rw, SEA_Y + 9, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawRings(ctx, s) {
  for (const ring of s.rings) {
    if (ring.passed || ring.missed) continue;
    const x = worldToScreenX(s.camX, ring.x);
    if (x < -80 || x > 1360) continue;
    const y = altToScreenY(ring.altitude);
    const r = ring.radiusM * ALT_PX;
    const pulse = 1 + Math.sin(s.time * 3 + ring.x) * 0.06;
    const glow = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 1.7);
    glow.addColorStop(0, 'rgba(255,181,46,0.35)');
    glow.addColorStop(1, 'rgba(255,181,46,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - r * 1.7, y - r * 1.7, r * 3.4, r * 3.4);
    ctx.strokeStyle = PALETTE.lanternGold;
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(x, y, r * pulse, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = PALETTE.lanternGlow;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, r * pulse, 0, Math.PI * 2); ctx.stroke();
    // Little lanterns hanging on the ring.
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + s.time * 0.4;
      ctx.fillStyle = PALETTE.lanternWarm;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * r * pulse, y + Math.sin(a) * r * pulse, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawPlane(ctx, s) {
  const x = s.planeScreenX, y = s.planeScreenY;
  const plane = s.plane;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((plane.bankDeg * Math.PI) / 180);
  // The plane is the hero of every screenshot: draw it twice life-size
  // so it fills ~20% of the frame height instead of ~8%.
  ctx.scale(2, 2);
  // Boost speed lines.
  if (plane.boostSeconds > 0) {
    ctx.strokeStyle = 'rgba(255,217,122,0.7)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const ly = -30 + i * 15;
      ctx.beginPath(); ctx.moveTo(-120 - i * 8, ly); ctx.lineTo(-70, ly); ctx.stroke();
    }
  }
  // Pontoons.
  ctx.fillStyle = '#3a2c1c';
  ctx.fillRect(-52, 16, 92, 9);
  ctx.fillRect(-52, 30, 92, 7);
  ctx.fillStyle = '#5a4632';
  ctx.fillRect(-52, 16, 92, 3);
  // Fuselage.
  ctx.fillStyle = PALETTE.planeBody;
  ctx.beginPath();
  ctx.moveTo(-78, 2); ctx.quadraticCurveTo(-60, -16, -10, -16);
  ctx.lineTo(58, -12); ctx.quadraticCurveTo(86, -8, 92, 0);
  ctx.quadraticCurveTo(60, 8, -20, 8); ctx.quadraticCurveTo(-70, 8, -78, 2);
  ctx.closePath(); ctx.fill();
  // Trim stripe + registration.
  ctx.fillStyle = PALETTE.planeTrim;
  ctx.fillRect(-58, -4, 132, 5);
  ctx.fillStyle = '#3a2c1c';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillText('LR-7', -46, -6);
  // Cockpit glass.
  ctx.fillStyle = PALETTE.planeGlass;
  ctx.beginPath();
  ctx.moveTo(28, -15); ctx.quadraticCurveTo(52, -14, 58, -8);
  ctx.lineTo(34, -6); ctx.closePath(); ctx.fill();
  // Wing (upper, seen edge-on with dihedral hint).
  ctx.fillStyle = '#d9cba6';
  ctx.beginPath();
  ctx.moveTo(-18, -14); ctx.lineTo(6, -34); ctx.lineTo(22, -34); ctx.lineTo(10, -12);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.planeTrim;
  ctx.fillRect(-2, -34, 8, 4);
  // Tail.
  ctx.fillStyle = PALETTE.planeTrim;
  ctx.beginPath();
  ctx.moveTo(-78, -2); ctx.lineTo(-96, -30); ctx.lineTo(-84, -30); ctx.lineTo(-66, -8);
  ctx.closePath(); ctx.fill();
  // Propeller (spinning blur + hub).
  ctx.fillStyle = 'rgba(230,220,200,0.35)';
  ctx.beginPath(); ctx.ellipse(94, -2, 5, 30 + Math.sin(s.time * 40) * 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2c2118';
  ctx.beginPath(); ctx.arc(94, -2, 5, 0, Math.PI * 2); ctx.fill();
  // Nav lights.
  ctx.fillStyle = '#ff3b30';
  ctx.beginPath(); ctx.arc(-20, -34, 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#39ff7a';
  ctx.beginPath(); ctx.arc(88, 4, 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawFarIsles(ctx, W, s) {
  // Distant islands on the horizon — low, hazy, each with a scatter of
  // uneven lights, so the night feels inhabited far beyond the route.
  const far = [
    { x: 150, w: 260, h: 46, lights: 9 },
    { x: 640, w: 320, h: 60, lights: 12 },
    { x: 1130, w: 240, h: 40, lights: 8 },
  ];
  for (let f = 0; f < far.length; f++) {
    const is = far[f];
    ctx.fillStyle = 'rgba(10,20,32,0.85)';
    ctx.beginPath();
    ctx.moveTo(is.x - is.w / 2, SEA_Y);
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      const y = SEA_Y - is.h * Math.sin(t * Math.PI) * (0.6 + hash(f * 17 + i * 5) * 0.5);
      ctx.lineTo(is.x - is.w / 2 + t * is.w, y);
    }
    ctx.lineTo(is.x + is.w / 2, SEA_Y);
    ctx.closePath(); ctx.fill();
    for (let i = 0; i < is.lights; i++) {
      const lx = is.x - is.w * 0.42 + hash(f * 23 + i * 3) * is.w * 0.84;
      const ly = SEA_Y - 6 - hash(f * 29 + i * 7) * (is.h * 0.7);
      ctx.globalAlpha = 0.4 + hash(f * 31 + i * 11) * 0.6;
      ctx.fillStyle = hash(f * 37 + i) < 0.7 ? PALETTE.lanternWarm : PALETTE.lanternGold;
      ctx.beginPath(); ctx.arc(lx, ly, 1.5 + hash(f * 41 + i * 13) * 2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

function drawPlaneReflection(ctx, s) {
  // The plane's shadow and a warm shimmer on the water below it — the
  // lower it flies, the stronger the reflection reads.
  const alt = s.plane.altitude;
  if (alt > 170 || s.planeScreenY >= SEA_Y) return;
  const strength = Math.max(0, 1 - alt / 170);
  const w = 210 * (0.6 + strength * 0.4);
  ctx.fillStyle = 'rgba(4,8,18,' + (0.22 * strength).toFixed(2) + ')';
  ctx.beginPath(); ctx.ellipse(s.planeScreenX, SEA_Y + 16, w / 2, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,181,46,' + (0.10 * strength).toFixed(2) + ')';
  ctx.beginPath(); ctx.ellipse(s.planeScreenX + 20, SEA_Y + 26, w * 0.32, 3, 0, 0, Math.PI * 2); ctx.fill();
}

function drawParticles(ctx, s) {
  for (const pt of s.particles.list) {
    const x = pt.x, y = pt.y;
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    if (pt.kind === 'ripple') {
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 2;
      const rr = pt.size + (1 - pt.life / pt.maxLife) * 46;
      ctx.beginPath(); ctx.ellipse(x, y, rr, rr * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
    } else {
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(x, y, pt.size, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  for (const pop of s.particles.popups) {
    ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
    ctx.font = 'bold ' + pop.size + 'px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(4,10,24,0.9)';
    ctx.strokeText(pop.text, pop.x, pop.y);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, pop.x, pop.y);
    ctx.textAlign = 'left';
  }
  ctx.globalAlpha = 1;
}

function drawRain(ctx, W, H, s) {
  if (!s.weather.storm) return;
  // Wind streaks: the gale drags faint diagonal lines across the sky.
  ctx.strokeStyle = 'rgba(180,210,255,0.10)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 10; i++) {
    const sx = ((hash(i * 61) * (W + 400) + s.time * 260) % (W + 400)) - 200;
    const sy = 60 + hash(i * 67) * 420;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - 130, sy + 26); ctx.stroke();
  }
  // Rain, slanted by the wind — drops of uneven length and slant.
  ctx.strokeStyle = 'rgba(180,210,255,0.45)';
  ctx.lineWidth = 1.5;
  for (const d of s.rainDrops) {
    ctx.beginPath();
    ctx.moveTo(d.x, d.y);
    ctx.lineTo(d.x - (d.slant || 8), d.y + d.len);
    ctx.stroke();
  }
  if (s.weather.lightning > 0) {
    ctx.fillStyle = 'rgba(220,235,255,' + (s.weather.lightning * 0.28) + ')';
    ctx.fillRect(0, 0, W, H);
    // Bolt with forks: a main jagged trunk plus two branches splitting off.
    const pts = [];
    let bx = 900, by = 0;
    pts.push([bx, by]);
    while (by < 420) { bx += (Math.random() - 0.5) * 90; by += 60; pts.push([bx, by]); }
    ctx.strokeStyle = 'rgba(255,255,240,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    pts.forEach(([px, py], i) => { if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); });
    ctx.stroke();
    ctx.lineWidth = 2;
    for (const bi of [2, 4]) {
      if (bi >= pts.length) continue;
      const [sx, sy] = pts[bi];
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      let fx = sx, fy = sy;
      const dir = bi === 2 ? 1 : -1;
      for (let k = 0; k < 3; k++) { fx += dir * (24 + Math.random() * 30); fy += 34 + Math.random() * 20; ctx.lineTo(fx, fy); }
      ctx.stroke();
    }
  }
}

function drawLandingBanner(ctx, W, l) {
  // Compact banner across the top: the scene stays bright and the plane,
  // spray and dock stay visible. No full-screen dim.
  const bw = 880, bh = 104, bx = (W - bw) / 2, by = 92;
  ctx.fillStyle = PALETTE.hudBack;
  ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 12); ctx.fill();
  ctx.strokeStyle = PALETTE.lanternGold;
  ctx.lineWidth = 2.5; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.lanternGold;
  ctx.font = 'bold 38px system-ui, sans-serif';
  ctx.fillText((l.perfect ? 'PERFECT LANDING  +' : 'LANDED  +') + l.total, W / 2, by + 48);
  ctx.fillStyle = PALETTE.hudWhite;
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText('accuracy ' + l.accuracy + '/50 · time ' + l.time + '/20 · angle ' + l.angle + '/20 · centreline ' + l.centreline + '/10', W / 2, by + 80);
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.hudCyan;
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(l.cargoNote + '  —  PRESS ENTER FOR THE NEXT LEG', W / 2, by + bh + 28);
  ctx.textAlign = 'left';
}

function drawOverlayPanel(ctx, W, H, lines, accent) {
  ctx.fillStyle = 'rgba(3,8,20,0.72)';
  ctx.fillRect(0, 0, W, H);
  const pw = 640, ph = 64 + lines.length * 44;
  const px = (W - pw) / 2, py = (H - ph) / 2;
  ctx.fillStyle = PALETTE.hudBack;
  ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 14); ctx.fill();
  ctx.strokeStyle = accent || PALETTE.hudAmber;
  ctx.lineWidth = 2; ctx.stroke();
  ctx.textAlign = 'center';
  lines.forEach((ln, i) => {
    ctx.fillStyle = ln.color || PALETTE.hudWhite;
    ctx.font = ln.big ? 'bold 40px system-ui, sans-serif' : 'bold 19px system-ui, sans-serif';
    ctx.fillText(ln.text, W / 2, py + 52 + i * 44);
  });
  ctx.textAlign = 'left';
}

export function drawMapScreen(ctx, W, H, s) {
  drawSky(ctx, W, H, s, true); // no mist line on the map: it crossed the isle labels
  ctx.fillStyle = 'rgba(3,8,20,0.55)';
  ctx.fillRect(0, 0, W, H);
  // Title.
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.lanternGold;
  ctx.font = 'bold 54px Georgia, serif';
  ctx.fillText('LANTERN RUN', W / 2, 78);
  ctx.fillStyle = PALETTE.hudWhite;
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(3,8,20,0.75)';
  ctx.fillRect(90, 86, 1100, 32);
  ctx.fillStyle = PALETTE.hudWhite;
  ctx.fillText('NIGHT COURIER OF THE EMBER ISLES  —  7 NIGHTS · 6 ROUTES · 8 CARGO · 12 UPGRADES', W / 2, 110);
  ctx.textAlign = 'left';
  // Compass rose in the empty top-left, and a few lanterns drifting there.
  const ccx = 118, ccy = 196;
  ctx.strokeStyle = 'rgba(255,181,46,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(ccx, ccy, 44, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(ccx, ccy, 30, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = PALETTE.lanternGold;
  ctx.beginPath(); ctx.moveTo(ccx, ccy - 44); ctx.lineTo(ccx + 8, ccy); ctx.lineTo(ccx, ccy + 44); ctx.lineTo(ccx - 8, ccy); ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.hudCyan;
  ctx.beginPath(); ctx.moveTo(ccx - 44, ccy); ctx.lineTo(ccx, ccy - 8); ctx.lineTo(ccx + 44, ccy); ctx.lineTo(ccx, ccy + 8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.hudWhite;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', ccx, ccy - 52);
  ctx.fillText('E', ccx + 58, ccy + 5);
  ctx.fillText('S', ccx, ccy + 66);
  ctx.fillText('W', ccx - 58, ccy + 5);
  ctx.textAlign = 'left';
  for (let k = 0; k < 5; k++) {
    const fx = 210 + hash(k * 71) * 150;
    const fy = 150 + hash(k * 73) * 110 + Math.sin(s.time * 0.7 + k * 2) * 4;
    const fr = 3 + hash(k * 79) * 3;
    ctx.fillStyle = 'rgba(255,181,46,0.18)';
    ctx.beginPath(); ctx.arc(fx, fy, fr * 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,181,46,' + (0.5 + hash(k * 83) * 0.45).toFixed(2) + ')';
    ctx.beginPath(); ctx.arc(fx, fy, fr, 0, Math.PI * 2); ctx.fill();
  }
  // Map: six isles in a chain, routes between them.
  const mapY = 320;
  const pts = ISLE_NAMES.map((n, i) => ({ x: 120 + i * 208, y: mapY + Math.sin(i * 1.3) * 92, name: n }));
  ctx.strokeStyle = 'rgba(255,181,46,0.6)';
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  pts.forEach((p, i) => { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
  ctx.stroke();
  ctx.setLineDash([]);
  pts.forEach((p, i) => {
    const glow = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, 52);
    glow.addColorStop(0, 'rgba(255,181,46,0.5)');
    glow.addColorStop(1, 'rgba(255,181,46,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(p.x - 52, p.y - 52, 104, 104);
    ctx.fillStyle = PALETTE.lanternGold;
    ctx.beginPath(); ctx.arc(p.x, p.y, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1a1206';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(i + 1), p.x, p.y + 5);
    ctx.fillStyle = PALETTE.hudWhite;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(p.name.toUpperCase(), p.x, p.y + 38);
    // Each isle's own mark, drawn above its node: lighthouse, lantern,
    // moth, bell, flame, candle — the map reads as six different places.
    const gy = p.y - 30;
    ctx.strokeStyle = PALETTE.lanternGold;
    ctx.fillStyle = PALETTE.lanternGold;
    ctx.lineWidth = 2;
    if (i === 0) { // lighthouse
      ctx.fillRect(p.x - 2, gy - 8, 4, 12);
      ctx.beginPath(); ctx.arc(p.x, gy - 10, 3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(p.x, gy - 10); ctx.lineTo(p.x + 14, gy - 16); ctx.lineTo(p.x + 14, gy - 6); ctx.closePath(); ctx.fill();
    } else if (i === 1) { // hanging lantern
      ctx.beginPath(); ctx.moveTo(p.x, gy - 12); ctx.lineTo(p.x, gy - 6); ctx.stroke();
      ctx.beginPath(); ctx.arc(p.x, gy, 6, 0, Math.PI * 2); ctx.fill();
    } else if (i === 2) { // moth wings
      ctx.beginPath(); ctx.ellipse(p.x - 5, gy, 5, 8, -0.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(p.x + 5, gy, 5, 8, 0.5, 0, Math.PI * 2); ctx.fill();
    } else if (i === 3) { // bell
      ctx.beginPath(); ctx.arc(p.x, gy + 2, 7, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(p.x, gy + 9, 2, 0, Math.PI * 2); ctx.fill();
    } else if (i === 4) { // flame
      ctx.beginPath(); ctx.moveTo(p.x, gy - 12); ctx.quadraticCurveTo(p.x + 8, gy, p.x, gy + 6); ctx.quadraticCurveTo(p.x - 8, gy, p.x, gy - 12); ctx.fill();
    } else { // candle
      ctx.fillRect(p.x - 3, gy - 4, 6, 12);
      ctx.beginPath(); ctx.arc(p.x, gy - 8, 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.textAlign = 'left';
  });
  // The Dawn Skiff itself, mid-route between Lantern Rock and Moth Cove,
  // with a dotted wake behind it — the route is a flight in progress.
  const p1 = pts[1], p2 = pts[2];
  const mt = 0.45 + Math.sin(s.time * 0.5) * 0.03;
  const mx = p1.x + (p2.x - p1.x) * mt, my = p1.y + (p2.y - p1.y) * mt;
  const ang = Math.atan2(p2.y - p1.y, p2.x - p1.x);
  ctx.save();
  ctx.translate(mx, my - 26);
  ctx.rotate(ang);
  ctx.fillStyle = 'rgba(255,181,46,0.5)';
  for (let d = 1; d <= 3; d++) { ctx.beginPath(); ctx.arc(-14 - d * 12, 0, 2.5, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = PALETTE.planeBody;
  ctx.beginPath(); ctx.ellipse(0, 0, 16, 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.planeTrim;
  ctx.beginPath(); ctx.moveTo(-4, -3); ctx.lineTo(2, -12); ctx.lineTo(6, -12); ctx.lineTo(2, -2); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = PALETTE.hudAmber;
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('LR-7 · LEG 2', mx, my - 44);
  ctx.textAlign = 'left';
  // Leg labels along each route segment — uneven on purpose, following the
  // zigzag, and kept clear of the isle names below the nodes.
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,196,77,0.85)';
  for (let i = 0; i < pts.length - 1; i++) {
    const lx = (pts[i].x + pts[i + 1].x) / 2;
    // Legs 3 and 5 flip below the line so they never run into BELL STRAND
    // / FOXLIGHT ISLE; leg 4 flips above for the same reason.
    const off = (i === 2 || i === 4) ? 22 : (i === 3) ? -16 : (i % 2 === 0 ? -16 : 22);
    const ly = (pts[i].y + pts[i + 1].y) / 2 + off;
    ctx.textAlign = 'center';
    ctx.fillText('LEG ' + (i + 1) + ' · 1.5 KM', lx, ly);
  }
  ctx.textAlign = 'left';
  // Night list (left) + planes (right).
  ctx.fillStyle = PALETTE.hudBack;
  ctx.beginPath(); ctx.roundRect(60, 458, 560, 284, 12); ctx.fill();
  ctx.fillStyle = PALETTE.hudAmber;
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText('THE SEVEN NIGHTS', 80, 488);
  ctx.fillStyle = PALETTE.hudWhite;
  ctx.font = '15px system-ui, sans-serif';
  const nights = ['1  First Light — letters to all 6 isles', '2  Glass Run — fragile lanterns', '3  Storm Night ★ — medicine in the gale', '4  Cake Dash — timed, before midnight', '5  Ember Gale ★ — firework shells', '6  Star Maps — the high road', '7  Grand Finale ★ — every isle, one storm'];
  nights.forEach((n, i) => ctx.fillText(n, 80, 518 + i * 28));
  ctx.fillStyle = PALETTE.hudBack;
  ctx.beginPath(); ctx.roundRect(660, 458, 560, 284, 12); ctx.fill();
  ctx.fillStyle = PALETTE.hudAmber;
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText('THREE PLANES  ·  TWELVE UPGRADES', 680, 488);
  ctx.fillStyle = PALETTE.hudWhite;
  ctx.font = '15px system-ui, sans-serif';
  PLANES.forEach((p, i) => ctx.fillText('✈  ' + p.name + ' — ' + p.role + ' (' + p.speed + ' kt)', 680, 518 + i * 28));
  const ups = UPGRADES.slice(0, 3).map((u) => u.name).join(' · ');
  const ups2 = UPGRADES.slice(3, 6).map((u) => u.name).join(' · ') + ' · +6 more';
  ctx.fillText('Upgrades: ' + ups, 680, 620);
  ctx.fillText(ups2, 680, 644);
  ctx.fillStyle = PALETTE.hudCyan;
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('★ = STORM NIGHT (boss-equivalent)', 680, 660);
  ctx.fillStyle = 'rgba(244,241,228,0.75)';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Route: 7,500 m of open water — fuel at every lit dock.', 680, 692);
  ctx.fillText('Next up: Night 1 — First Light · cargo: Festival Letters.', 680, 716);
  ctx.fillStyle = PALETTE.lanternGold;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PRESS ENTER TO FLY  —  ARROWS / WASD TO STEER  —  SPACE TO FLARE', W / 2, 770);
  ctx.textAlign = 'left';
}

export function drawScene(ctx, W, H, s) {
  if (s.state === 'map' || s.state === 'title') { drawMapScreen(ctx, W, H, s); return; }
  drawSky(ctx, W, H, s);
  drawFarIsles(ctx, W, s);
  for (const isle of s.world.isles) drawIsle(ctx, s, isle);
  drawSea(ctx, W, H, s);
  // Re-draw the near isles' runway glow above the sea, bright enough to
  // read as a lit strip leading toward the dock.
  for (const isle of s.world.isles) {
    const rx = worldToScreenX(s.camX, isle.runwayX);
    const rw = isle.runwayLengthM * PX_PER_M;
    if (rx + rw > 0 && rx < 1280) {
      const rg = ctx.createLinearGradient(0, SEA_Y, 0, SEA_Y + 18);
      rg.addColorStop(0, 'rgba(127,227,255,0.55)');
      rg.addColorStop(1, 'rgba(127,227,255,0.05)');
      ctx.fillStyle = rg;
      ctx.fillRect(rx, SEA_Y + 2, rw, 16);
      ctx.fillStyle = PALETTE.runwayGlow;
      for (let i = 0; i <= 8; i++) {
        ctx.beginPath();
        ctx.arc(rx + (i / 8) * rw, SEA_Y + 9, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  drawRings(ctx, s);
  drawPlane(ctx, s);
  drawPlaneReflection(ctx, s);
  drawParticles(ctx, s);
  drawRain(ctx, W, H, s);
  drawHUD(ctx, W, H, s);

  if (s.state === 'landed' && s.landing) {
    // The dock cheers: a warm glow swells over the isle and its lights.
    const dock = s.world.isles[2];
    const dx = worldToScreenX(s.camX, dock.x);
    const pulse = 0.5 + Math.sin(s.time * 2.2) * 0.18;
    const cg = ctx.createRadialGradient(dx, SEA_Y - 30, 10, dx, SEA_Y - 30, 260);
    cg.addColorStop(0, 'rgba(255,181,46,' + (0.30 * pulse + 0.12).toFixed(2) + ')');
    cg.addColorStop(1, 'rgba(255,181,46,0)');
    ctx.fillStyle = cg;
    ctx.fillRect(dx - 260, SEA_Y - 290, 520, 320);
    drawLandingBanner(ctx, W, s.landing);
  }
  if (s.state === 'crashed') {
    drawOverlayPanel(ctx, W, H, [
      { text: 'CRASHED — HULL BREACHED', big: true, color: PALETTE.hudRed },
      { text: 'The festival waits for no courier. The Dawn Skiff is patched and ready.' },
      { text: 'PRESS ENTER TO FLY AGAIN', color: PALETTE.hudCyan },
    ], PALETTE.hudRed);
  }
  if (s.state === 'outoffuel') {
    drawOverlayPanel(ctx, W, H, [
      { text: 'OUT OF FUEL — DITCHED AT SEA', big: true, color: PALETTE.hudRed },
      { text: 'A fishing boat tows you to the nearest lit dock. Refuel and go again.' },
      { text: 'PRESS ENTER TO FLY AGAIN', color: PALETTE.hudCyan },
    ], PALETTE.hudRed);
  }
}
