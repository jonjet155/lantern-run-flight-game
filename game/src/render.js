// render.js — draws the whole scene: sky, sea, islands, rings, the plane.
// Side-view chase: the plane sits at a fixed screen spot and the world
// scrolls past it. One scale for the world, one for altitude.
import { PALETTE, PLANES, UPGRADES, ISLE_NAMES } from './config.js';
import { drawHUD } from './hud.js';

export const PX_PER_M = 0.55;
export const ALT_PX = 1.05;
export const SEA_Y = 640;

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
  // Lantern canopy: strings of festival lanterns strung across the
  // mid-sky, so the band between the HUD and the mist line is never empty.
  for (const baseY of [178, 296]) {
    ctx.strokeStyle = 'rgba(60,44,20,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 16) {
      const y = baseY + Math.sin((x / W) * Math.PI * 2.2) * 14 + Math.sin(x * 0.01) * 4;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    for (let x = 24; x < W; x += 52) {
      const y = baseY + Math.sin((x / W) * Math.PI * 2.2) * 14 + Math.sin(x * 0.01) * 4;
      ctx.fillStyle = 'rgba(255,181,46,0.18)';
      ctx.beginPath(); ctx.arc(x, y + 8, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = ((x / 52) % 2 === 0) ? 'rgba(255,181,46,0.95)' : 'rgba(255,122,46,0.95)';
      ctx.beginPath(); ctx.arc(x, y + 8, 5, 0, Math.PI * 2); ctx.fill();
    }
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
  // Wave sparkle.
  ctx.fillStyle = 'rgba(127,227,255,0.25)';
  for (let i = 0; i < 40; i++) {
    const x = ((i * 173 + s.time * 30) % (W + 40)) - 20;
    const y = SEA_Y + 14 + ((i * 61) % 130);
    ctx.fillRect(x, y, 14, 2);
  }
}

function drawIsle(ctx, s, isle) {
  const x = worldToScreenX(s.camX, isle.x);
  const w = isle.widthM * PX_PER_M;
  if (x + w < -50 || x - w > 1330) return;
  const peakY = SEA_Y - isle.peakM * ALT_PX * 0.55;
  // Silhouette.
  ctx.fillStyle = PALETTE.island;
  ctx.beginPath();
  ctx.moveTo(x - w, SEA_Y);
  ctx.quadraticCurveTo(x - w * 0.5, peakY, x, peakY);
  ctx.quadraticCurveTo(x + w * 0.5, peakY + 30, x + w, SEA_Y);
  ctx.closePath(); ctx.fill();
  // Warm windows / dock lights.
  const glow = ctx.createRadialGradient(x, SEA_Y - 26, 4, x, SEA_Y - 26, 110);
  glow.addColorStop(0, 'rgba(255,181,46,0.7)');
  glow.addColorStop(1, 'rgba(255,181,46,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 110, SEA_Y - 136, 220, 220);
  for (let i = 0; i < isle.dockLights; i++) {
    const lx = x - w * 0.45 + (i / Math.max(1, isle.dockLights - 1)) * w * 0.9;
    const ly = SEA_Y - 8 - ((i * 37) % 46);
    ctx.fillStyle = i % 3 === 0 ? PALETTE.lanternWarm : PALETTE.lanternGold;
    ctx.beginPath(); ctx.arc(lx, ly, 4, 0, Math.PI * 2); ctx.fill();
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

function drawParticles(ctx, s) {
  for (const pt of s.particles.list) {
    const x = pt.x, y = pt.y;
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(x, y, pt.size, 0, Math.PI * 2); ctx.fill();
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
  ctx.strokeStyle = 'rgba(180,210,255,0.45)';
  ctx.lineWidth = 1.5;
  for (const d of s.rainDrops) {
    ctx.beginPath();
    ctx.moveTo(d.x, d.y);
    ctx.lineTo(d.x - 8, d.y + d.len);
    ctx.stroke();
  }
  if (s.weather.lightning > 0) {
    ctx.fillStyle = 'rgba(220,235,255,' + (s.weather.lightning * 0.28) + ')';
    ctx.fillRect(0, 0, W, H);
    // Bolt.
    ctx.strokeStyle = 'rgba(255,255,240,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    let bx = 900, by = 0;
    ctx.moveTo(bx, by);
    while (by < 420) { bx += (Math.random() - 0.5) * 90; by += 60; ctx.lineTo(bx, by); }
    ctx.stroke();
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
    ctx.textAlign = 'left';
  });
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
  ctx.fillStyle = PALETTE.lanternGold;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PRESS ENTER TO FLY  —  ARROWS / WASD TO STEER  —  SPACE TO FLARE', W / 2, 770);
  ctx.textAlign = 'left';
}

export function drawScene(ctx, W, H, s) {
  if (s.state === 'map' || s.state === 'title') { drawMapScreen(ctx, W, H, s); return; }
  drawSky(ctx, W, H, s);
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
  drawParticles(ctx, s);
  drawRain(ctx, W, H, s);
  drawHUD(ctx, W, H, s);

  if (s.state === 'landed' && s.landing) {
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
