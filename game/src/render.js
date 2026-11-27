/* Renderer: golden-hour sky, pseudo-3D track over the lagoon, the
   Senja Air prop plane in chase view, rings, runway, and the full HUD
   (altitude, speed, heading, fuel, hull, compass, artificial horizon). */
'use strict';

function project(wx, wy, wz, camX, camY, camZ) {
  var cz = wz - camZ;
  if (cz <= CFG.CAM_DEPTH) return null;
  var scale = CFG.CAM_DEPTH / cz;
  return {
    x: Math.round(CFG.W / 2 + scale * (wx - camX) * CFG.W / 2),
    y: Math.round(CFG.H / 2 - scale * (wy - camY) * CFG.H / 2),
    w: Math.round(scale * CFG.ROAD_W * CFG.W / 2),
    scale: scale
  };
}

function poly(ctx, x1, y1, x2, y2, x3, y3, x4, y4, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3); ctx.lineTo(x4, y4);
  ctx.closePath(); ctx.fill();
}

function drawSky(ctx, t, pitch) {
  var horizon = CFG.H * 0.46 - pitch * 26;
  var g = ctx.createLinearGradient(0, 0, 0, horizon + 4);
  g.addColorStop(0, CFG.SKY_TOP);
  g.addColorStop(0.55, CFG.SKY_MID);
  g.addColorStop(1, CFG.SKY_LOW);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CFG.W, horizon + 4);
  // Low sun with a warm glow, sinking toward the horizon.
  var sx = CFG.W * 0.76, sy = horizon - 58;
  var glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, 190);
  glow.addColorStop(0, 'rgba(255,233,168,0.95)');
  glow.addColorStop(0.25, 'rgba(255,122,60,0.55)');
  glow.addColorStop(1, 'rgba(255,122,60,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sx - 200, sy - 200, 400, 400);
  ctx.fillStyle = CFG.SUN_CORE;
  ctx.beginPath(); ctx.arc(sx, sy, 30, 0, Math.PI * 2); ctx.fill();
  // Drifting clouds, lit from below by the sunset.
  ctx.fillStyle = 'rgba(255,190,160,0.5)';
  for (var i = 0; i < 5; i++) {
    var cx = ((i * 317 + t * (6 + i * 2)) % (CFG.W + 360)) - 180;
    var cy = 52 + i * 34 + Math.sin(t * 0.3 + i) * 4;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 92 - i * 8, 15 + (i % 3) * 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // The volcano island on the horizon: the landmark every pilot knows.
  ctx.fillStyle = '#3a2350';
  ctx.beginPath();
  ctx.moveTo(CFG.W * 0.08, horizon + 2);
  ctx.lineTo(CFG.W * 0.2, horizon - 96);
  ctx.lineTo(CFG.W * 0.32, horizon + 2);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,190,160,0.55)';
  ctx.beginPath();
  ctx.ellipse(CFG.W * 0.2, horizon - 104, 26, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  return horizon;
}

function drawTrack(ctx, plane, track, horizon) {
  var camX = plane.x;
  var camY = track.groundAt(plane.z) + plane.alt + CFG.CAM_H;
  var camZ = plane.z;
  var base = Math.floor(camZ / CFG.SEG_LEN);
  var basePct = (camZ % CFG.SEG_LEN) / CFG.SEG_LEN;
  var x = 0;
  var dx = -(track.segments[base] ? track.segments[base].curve * basePct : 0);
  var sprites = [];
  var rings = [];
  // First pass, near to far: project every visible segment.
  var proj = [];
  for (var n = 0; n < CFG.DRAW; n++) {
    var seg = track.segments[base + n];
    if (!seg) break;
    var z1 = seg.index * CFG.SEG_LEN;
    var z2 = z1 + CFG.SEG_LEN;
    var p1 = project(x, seg.y, z1, camX, camY, camZ);
    var p2 = project(x + dx, seg.y, z2, camX, camY, camZ);
    x += dx; dx += seg.curve;
    if (!p1 || !p2) continue;
    proj.push({ seg: seg, p1: p1, p2: p2, z: z1 });
    if (seg.ring) rings.push({ seg: seg, p: p1, z: z1 });
    for (var s = 0; s < seg.sprites.length; s++) {
      sprites.push({ seg: seg, spr: seg.sprites[s], p: p1, z: z1 });
    }
  }
  // Second pass, far to near: painter's algorithm, nearer strips cover
  // farther ones, so hills and valleys read correctly with no clipping.
  for (var k = proj.length - 1; k >= 0; k--) {
    var item = proj[k];
    var sg = item.seg;
    var q1 = item.p1, q2 = item.p2;
    // Ground strip: sea, island grass, or runway asphalt.
    var alt = (sg.index % 2 === 0);
    if (sg.type === 'sea') {
      ctx.fillStyle = alt ? CFG.SEA_DEEP : CFG.SEA_SHALLOW;
      ctx.fillRect(0, q2.y, CFG.W, q1.y - q2.y + 1);
      // Sun glitter on the water.
      ctx.fillStyle = 'rgba(255,180,90,0.20)';
      ctx.fillRect(CFG.W * 0.62, q2.y, CFG.W * 0.28, q1.y - q2.y + 1);
    } else if (sg.type === 'island') {
      ctx.fillStyle = alt ? CFG.GRASS : CFG.GRASS_DARK;
      ctx.fillRect(0, q2.y, CFG.W, q1.y - q2.y + 1);
      ctx.fillStyle = CFG.SAND;
      ctx.fillRect(0, q2.y, CFG.W, 2);
    } else {
      ctx.fillStyle = alt ? CFG.ASPHALT : CFG.ASPHALT_DARK;
      ctx.fillRect(0, q2.y, CFG.W, q1.y - q2.y + 1);
      poly(ctx, q1.x - q1.w, q1.y, q1.x + q1.w, q1.y,
        q2.x + q2.w, q2.y, q2.x - q2.w, q2.y,
        alt ? '#454b59' : '#3a3f4a');
      // Centre line and edge lights on the strip.
      ctx.fillStyle = CFG.LINE;
      var lw = Math.max(1, q1.w * 0.02);
      ctx.fillRect(q1.x - lw / 2, q2.y, lw, q1.y - q2.y);
      ctx.fillStyle = '#7dff9a';
      ctx.fillRect(q1.x - q1.w - 3, q2.y, 3, q1.y - q2.y);
      ctx.fillRect(q1.x + q1.w, q2.y, 3, q1.y - q2.y);
    }
  }
  // Sprites, far to near.
  sprites.sort(function (a, b) { return b.z - a.z; });
  for (var i = 0; i < sprites.length; i++) {
    drawSprite(ctx, sprites[i], camX, camY, camZ);
  }
  // Rings, far to near, gold until flown.
  rings.sort(function (a, b) { return b.z - a.z; });
  for (var j = 0; j < rings.length; j++) {
    drawRing(ctx, rings[j], camX, camY, camZ);
  }
}

function drawSprite(ctx, item, camX, camY, camZ) {
  var seg = item.seg, spr = item.spr;
  var wx = spr.x * CFG.ROAD_W;
  var p = project(wx, seg.y, seg.index * CFG.SEG_LEN, camX, camY, camZ);
  if (!p) return;
  var h = Math.max(2, Math.round(p.scale * 340 * CFG.H / 40));
  ctx.save();
  ctx.translate(p.x, p.y);
  if (spr.kind === 'palm') {
    ctx.strokeStyle = '#4a2f1d'; ctx.lineWidth = Math.max(1, h * 0.05);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(h * 0.08, -h * 0.6, 0, -h);
    ctx.stroke();
    ctx.strokeStyle = '#2f7a3e'; ctx.lineWidth = Math.max(1, h * 0.04);
    for (var f = 0; f < 5; f++) {
      var a = -Math.PI * (0.15 + f * 0.18);
      ctx.beginPath(); ctx.moveTo(0, -h);
      ctx.quadraticCurveTo(Math.cos(a) * h * 0.5, -h + Math.sin(a) * h * 0.45,
        Math.cos(a) * h * 0.85, -h + Math.sin(a) * h * 0.6);
      ctx.stroke();
    }
  } else if (spr.kind === 'hut') {
    ctx.fillStyle = '#8a5a34';
    ctx.fillRect(-h * 0.28, -h * 0.42, h * 0.56, h * 0.42);
    ctx.fillStyle = '#c96f2e';
    ctx.beginPath();
    ctx.moveTo(-h * 0.36, -h * 0.4); ctx.lineTo(0, -h * 0.85);
    ctx.lineTo(h * 0.36, -h * 0.4); ctx.closePath(); ctx.fill();
  } else if (spr.kind === 'buoy') {
    ctx.fillStyle = '#ff5d5d';
    ctx.beginPath(); ctx.moveTo(0, -h * 0.5);
    ctx.lineTo(h * 0.18, 0); ctx.lineTo(-h * 0.18, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.arc(0, -h * 0.62, Math.max(1, h * 0.06), 0, Math.PI * 2);
    ctx.fill();
  } else if (spr.kind === 'sock') {
    ctx.strokeStyle = '#d8d8d8'; ctx.lineWidth = Math.max(1, h * 0.03);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -h); ctx.stroke();
    ctx.fillStyle = '#ff8c1a';
    ctx.beginPath(); ctx.moveTo(0, -h);
    ctx.lineTo(h * 0.5, -h * 0.82); ctx.lineTo(0, -h * 0.64);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

function drawRing(ctx, item, camX, camY, camZ) {
  var ring = item.seg.ring;
  var wx = ring.x * CFG.ROAD_W;
  var wy = item.seg.y + ring.h;
  var p = project(wx, wy, item.seg.index * CFG.SEG_LEN, camX, camY, camZ);
  if (!p) return;
  var rx = Math.max(2, p.scale * ring.r * CFG.W / 2);
  var ry = rx * 0.42;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.strokeStyle = ring.hit ? CFG.GOOD : CFG.RING;
  ctx.shadowColor = ring.hit ? CFG.GOOD : CFG.RING_GLOW;
  ctx.shadowBlur = 18;
  ctx.lineWidth = Math.max(2, rx * 0.12);
  ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.lineWidth = Math.max(1, rx * 0.04);
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath(); ctx.ellipse(0, 0, rx * 0.86, ry * 0.86, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}
