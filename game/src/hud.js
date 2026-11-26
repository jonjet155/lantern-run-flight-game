// hud.js — the instrument panel. Six groups, big numbers, dark backing.
// Speed bottom-left, altitude bottom-right, heading strip top-centre,
// fuel + throttle bottom-centre, objective top-left, bank gauge by the plane.
import { PALETTE } from './config.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.hudBack;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(127,227,255,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

export function drawHUD(ctx, W, H, s) {
  const plane = s.plane;
  ctx.textBaseline = 'alphabetic';

  // Objective, top-left.
  panel(ctx, 16, 14, 330, 64);
  ctx.fillStyle = PALETTE.hudAmber;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('NIGHT ' + s.night.night + ' — ' + s.night.name.toUpperCase(), 30, 38);
  ctx.fillStyle = PALETTE.hudWhite;
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.fillText(s.objectiveText, 30, 64);

  // Heading strip, top-centre.
  const hx = W / 2 - 190, hw = 380;
  panel(ctx, hx, 14, hw, 52);
  ctx.save();
  ctx.beginPath(); ctx.rect(hx, 14, hw, 52); ctx.clip();
  ctx.fillStyle = PALETTE.hudCyan;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const headings = [0, 45, 90, 135, 180, 225, 270, 315];
  const labels = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  for (let i = 0; i < 8; i++) {
    let rel = ((headings[i] - s.heading + 540) % 360) - 180;
    const px = hx + hw / 2 + rel * 2.1;
    if (px < hx + 14 || px > hx + hw - 14) continue;
    ctx.fillText(labels[i], px, 34);
    ctx.fillRect(px - 1, 46, 2, 12);
  }
  ctx.restore();
  ctx.fillStyle = PALETTE.hudAmber;
  ctx.textAlign = 'center';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText(Math.round(s.heading) + '°', W / 2, 62);
  ctx.textAlign = 'left';
  // Centre caret.
  ctx.fillStyle = PALETTE.hudAmber;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 7, 14); ctx.lineTo(W / 2 + 7, 14); ctx.lineTo(W / 2, 26); ctx.closePath();
  ctx.fill();

  // Score + hearts, top-right.
  panel(ctx, W - 246, 14, 230, 64);
  ctx.fillStyle = PALETTE.hudWhite;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(String(plane.score).padStart(5, '0'), W - 30, 46);
  ctx.fillStyle = PALETTE.hudAmber;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('SCORE', W - 30, 68);
  ctx.textAlign = 'left';
  for (let i = 0; i < plane.damageMax; i++) {
    ctx.fillStyle = i < plane.damageMax - plane.damage ? PALETTE.hudGreen : PALETTE.hudRed;
    ctx.beginPath();
    ctx.arc(W - 226 + i * 26, 44, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Speed, bottom-left. Altitude, bottom-right. Big numbers.
  panel(ctx, 16, H - 92, 210, 76);
  ctx.fillStyle = PALETTE.hudAmber;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('SPEED', 30, H - 66);
  ctx.fillStyle = PALETTE.hudWhite;
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText(Math.round(plane.speedKn), 30, H - 28);
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.hudCyan;
  ctx.fillText('KT', 150, H - 28);

  panel(ctx, W - 226, H - 92, 210, 76);
  ctx.fillStyle = PALETTE.hudAmber;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('ALTITUDE', W - 212, H - 66);
  ctx.fillStyle = PALETTE.hudWhite;
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(Math.round(plane.altitude), W - 56, H - 28);
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.hudCyan;
  ctx.fillText('M', W - 30, H - 28);
  ctx.textAlign = 'left';

  // Fuel bar + throttle, bottom-centre.
  const fx = W / 2 - 190;
  panel(ctx, fx, H - 92, 380, 76);
  ctx.fillStyle = PALETTE.hudAmber;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('FUEL', fx + 14, H - 66);
  const fuelW = 352;
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(fx + 14, H - 56, fuelW, 16);
  const fuelFrac = Math.max(0, plane.fuel / plane.fuelMax);
  ctx.fillStyle = fuelFrac > 0.3 ? PALETTE.hudGreen : PALETTE.hudRed;
  ctx.fillRect(fx + 14, H - 56, fuelW * fuelFrac, 16);
  ctx.fillStyle = PALETTE.hudWhite;
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText(Math.round(plane.fuel) + ' / ' + plane.fuelMax, fx + 14, H - 26);
  ctx.fillStyle = PALETTE.hudCyan;
  ctx.textAlign = 'right';
  ctx.fillText('THR ' + Math.round(plane.throttle) + '%', fx + 366, H - 26);
  ctx.textAlign = 'left';
  if (plane.altitude > 260) {
    ctx.fillStyle = PALETTE.hudRed;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('ABOVE MIST — FUEL BURNING FAST', fx + 14, H - 96 - 8 + 8);
  }

  // Bank indicator: a small wings-level gauge drawn under the plane.
  // Skipped when the plane sits on the water: the gauge would collide
  // with the fuel panel at the bottom of the screen.
  if (s.planeScreenY <= 600) {
    const bx = s.planeScreenX, by = s.planeScreenY + 78;
    ctx.save();
    ctx.translate(bx, by);
    ctx.strokeStyle = 'rgba(244,241,228,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 26, Math.PI, 0); ctx.stroke();
    ctx.rotate((plane.bankDeg * Math.PI) / 180);
    ctx.fillStyle = PALETTE.hudAmber;
    ctx.fillRect(-26, -3, 52, 6);
    ctx.restore();
    ctx.fillStyle = PALETTE.hudWhite;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BANK ' + Math.round(plane.bankDeg) + '°', bx, by + 46);
    ctx.textAlign = 'left';
  }

  // Target arrow: points at the next dock or ring.
  if (s.targetAngle !== null && s.targetAngle !== undefined) {
    const ax = W / 2 + 260, ay = 92;
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(s.targetAngle);
    ctx.fillStyle = PALETTE.lanternGold;
    ctx.beginPath();
    ctx.moveTo(26, 0); ctx.lineTo(-12, -13); ctx.lineTo(-6, 0); ctx.lineTo(-12, 13);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.fillStyle = PALETTE.hudAmber;
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText(s.targetLabel || 'TARGET', ax - 30, ay + 44);
  }
}
