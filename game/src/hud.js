/* Chase-view aircraft, instruments and screens: HUD (ALT/SPD/HDG,
   fuel, hull, compass, artificial horizon, throttle), title, briefing,
   pause, landed, crashed and win screens. */
'use strict';

function drawAircraft(ctx, plane, t, dy, sc) {
  var cx = CFG.W / 2;
  var cy = CFG.H * 0.66 - plane.pitch * 16 + (dy || 0);
  var s = sc || 1.0;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(plane.bank * 0.55);
  ctx.scale(s, s);
  // Soft shadow far below on the ground haze.
  ctx.fillStyle = 'rgba(20,10,40,0.25)';
  ctx.beginPath(); ctx.ellipse(0, 96, 74, 10, 0, 0, Math.PI * 2); ctx.fill();
  // Wings: high-wing, cream with orange tips, thick enough to read.
  ctx.fillStyle = '#f7ead0';
  ctx.beginPath();
  ctx.moveTo(-122, 2); ctx.lineTo(-16, -12); ctx.lineTo(16, -12); ctx.lineTo(122, 2);
  ctx.lineTo(106, 22); ctx.lineTo(-106, 22); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ff8c1a';
  ctx.fillRect(-122, 2, 18, 18); ctx.fillRect(104, 2, 18, 18);
  // Wingtip lights: green left, red right — lit, as flown.
  ctx.fillStyle = '#39ff88';
  ctx.beginPath(); ctx.arc(-120, 12, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ff4d4d';
  ctx.beginPath(); ctx.arc(120, 12, 5, 0, Math.PI * 2); ctx.fill();
  // Fuselage, seen from behind and slightly above: a broad tail cone.
  ctx.fillStyle = '#ff7a3c';
  ctx.beginPath();
  ctx.moveTo(-22, -58); ctx.lineTo(22, -58); ctx.lineTo(32, 28);
  ctx.lineTo(16, 54); ctx.lineTo(-16, 54); ctx.lineTo(-32, 28);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c94f16';
  ctx.fillRect(-22, -58, 44, 10);
  ctx.fillStyle = 'rgba(255,233,168,0.5)';
  ctx.fillRect(-22, -44, 44, 4);
  // Tail fin with the Senja sun emblem.
  ctx.fillStyle = '#ff8c1a';
  ctx.beginPath();
  ctx.moveTo(-17, -56); ctx.lineTo(0, -108); ctx.lineTo(17, -56);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.arc(0, -74, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ff7a3c';
  ctx.beginPath(); ctx.arc(0, -74, 4, 0, Math.PI * 2); ctx.fill();
  // Horizontal stabiliser.
  ctx.fillStyle = '#f7ead0';
  ctx.fillRect(-56, -54, 112, 12);
  // Registration on the tail cone.
  ctx.fillStyle = '#2b1b4d';
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('PK-SENJA', 0, 42);
  // Prop blur: a faint disc ahead of the nose, spinning.
  var spin = (t * 22) % (Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,233,168,0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, 8, 44, 10, spin * 0.02, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function bar(ctx, x, y, w, h, frac, color, bg) {
  ctx.fillStyle = bg || 'rgba(10,8,24,0.65)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x + 2, y + 2, (w - 4) * clamp(frac, 0, 1), h - 4);
}

function drawHUD(ctx, plane, mission, stats, distKm, t) {
  var kmh = Math.round(plane.speed * 0.3);
  var alt = Math.round(plane.alt);
  var hdg = Math.round(plane.heading);
  ctx.save();
  // Top bar.
  ctx.fillStyle = 'rgba(12,8,28,0.72)';
  ctx.fillRect(0, 0, CFG.W, 64);
  ctx.fillStyle = CFG.HUD;
  ctx.font = 'bold 26px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('ALT ' + alt + ' m', 18, 28);
  ctx.fillText('SPD ' + kmh + ' km/h', 18, 56);
  ctx.fillText('HDG ' + ('00' + hdg).slice(-3) + '°', 250, 28);
  // Compass tape: three labels under the heading, clear of the speed
  // readout on the left and the ring counter in the middle.
  ctx.font = '16px monospace';
  ctx.fillStyle = CFG.HUD_DIM;
  var dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  for (var d = -1; d <= 1; d++) {
    var deg = ((hdg + d * 30) % 360 + 360) % 360;
    var label = dirs[Math.round(deg / 45) % 8];
    ctx.fillText(label, 330 + d * 40, 56);
  }
  ctx.fillStyle = CFG.HUD;
  ctx.fillRect(329, 44, 3, 16);
  // Mission + rings + distance, centred.
  ctx.textAlign = 'center';
  ctx.font = 'bold 20px monospace';
  ctx.fillText(mission.name, CFG.W / 2, 26);
  ctx.font = '17px monospace';
  ctx.fillStyle = CFG.HUD_DIM;
  ctx.fillText('RING ' + plane.ringsHit + '/' + stats.total +
    '   ·   TUJUAN ' + distKm.toFixed(1) + ' km', CFG.W / 2, 52);
  // Score, fuel, hull, right side.
  ctx.textAlign = 'right';
  ctx.fillStyle = CFG.HUD;
  ctx.font = 'bold 22px monospace';
  ctx.fillText('SKOR ' + G.score, CFG.W - 18, 28);
  ctx.font = '15px monospace';
  ctx.fillStyle = CFG.HUD_DIM;
  ctx.fillText('BAHAN BAKAR', CFG.W - 150, 48);
  bar(ctx, CFG.W - 138, 38, 120, 12,
    plane.fuel / CFG.FUEL_MAX,
    plane.fuel < 25 && Math.floor(t * 3) % 2 === 0 ? CFG.BAD : '#ffb347');
  ctx.fillText('LAMBUNG', CFG.W - 150, 62 - 2);
  bar(ctx, CFG.W - 138, 54, 120, 8,
    plane.hull / CFG.HULL_MAX,
    plane.hull < 35 ? CFG.BAD : CFG.GOOD);
  // Artificial horizon, bottom-left: sky/ground split, banked.
  var ax = 74, ay = CFG.H - 74, ar = 46;
  ctx.save();
  ctx.translate(ax, ay);
  ctx.beginPath(); ctx.arc(0, 0, ar, 0, Math.PI * 2); ctx.clip();
  ctx.rotate(-plane.bank * 0.55);
  ctx.fillStyle = '#7fb2e5';
  ctx.fillRect(-ar, -ar - plane.pitch * 12, ar * 2, ar + plane.pitch * 12);
  ctx.fillStyle = '#5d4a35';
  ctx.fillRect(-ar, plane.pitch * -12, ar * 2, ar * 2);
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(-ar, -2 - plane.pitch * 12, ar * 2, 3);
  ctx.restore();
  ctx.strokeStyle = CFG.HUD;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(ax, ay, ar, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = CFG.HUD;
  ctx.beginPath(); ctx.moveTo(ax - 8, ay); ctx.lineTo(ax + 8, ay);
  ctx.lineTo(ax, ay + 5); ctx.closePath(); ctx.fill();
  ctx.font = '13px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('HORIZON', ax, ay + ar + 16);
  // Throttle lever, bottom-right.
  var tx = CFG.W - 74, ty = CFG.H - 74;
  ctx.fillStyle = 'rgba(12,8,28,0.72)';
  ctx.fillRect(tx - 30, ty - 46, 60, 108);
  bar(ctx, tx - 8, ty - 38, 16, 76, plane.throttle, '#ffb347');
  ctx.fillStyle = CFG.HUD;
  ctx.font = '13px monospace';
  ctx.fillText('THR ' + Math.round(plane.throttle * 100) + '%', tx, ty + 56);
  ctx.fillText('▲ SHIFT  ▼ CTRL', tx, ty + 72);
  // Warning lamps.
  var warnY = 84;
  if (plane.fuel < 25) {
    if (Math.floor(t * 3) % 2 === 0) lamp(ctx, 'BAHAN BAKAR RENDAH', warnY);
    warnY += 26;
  }
  if (plane.storm) { lamp(ctx, 'BADAI — LAMBUNG TERKIKIS', warnY); warnY += 26; }
  if (plane.alt < 6 && plane.speed > 3000) {
    lamp(ctx, 'TERLALU RENDAH — NAIK!', warnY);
  }
  ctx.restore();
}

function lamp(ctx, text, y) {
  ctx.fillStyle = 'rgba(120,10,10,0.85)';
  ctx.fillRect(CFG.W / 2 - 130, y - 18, 260, 24);
  ctx.fillStyle = '#ffd2d2';
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('⚠ ' + text, CFG.W / 2, y);
}

function banner(ctx, text, sub, color) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = color || CFG.HUD;
  ctx.font = 'bold 44px monospace';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 12;
  ctx.fillText(text, CFG.W / 2, CFG.H * 0.34);
  ctx.shadowBlur = 0;
  if (sub) {
    ctx.font = '20px monospace';
    ctx.fillStyle = '#fff';
    ctx.fillText(sub, CFG.W / 2, CFG.H * 0.34 + 34);
  }
  ctx.restore();
}

function screenPanel(ctx, title, lines, foot) {
  ctx.save();
  // A centred card: the world (sky, sun, strip, aircraft) stays visible
  // around it, so the screen still shows the game itself.
  ctx.fillStyle = 'rgba(10,6,26,0.78)';
  ctx.fillRect(190, 80, 900, 560);
  ctx.strokeStyle = 'rgba(255,233,168,0.65)';
  ctx.lineWidth = 2;
  ctx.strokeRect(190, 80, 900, 560);
  ctx.textAlign = 'center';
  ctx.fillStyle = CFG.HUD;
  ctx.font = 'bold 56px monospace';
  ctx.fillText(title, CFG.W / 2, CFG.H * 0.26);
  ctx.fillStyle = '#fff';
  ctx.font = '21px monospace';
  var y = CFG.H * 0.26 + 52;
  for (var i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], CFG.W / 2, y);
    y += 32;
  }
  if (foot) {
    ctx.fillStyle = CFG.HUD_DIM;
    ctx.font = 'bold 19px monospace';
    ctx.fillText(foot, CFG.W / 2, CFG.H * 0.86);
  }
  ctx.restore();
}
