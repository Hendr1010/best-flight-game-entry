/* Senja Run — boot, state machine, game loop and screenshot staging.
   States: title -> brief -> fly <-> pause -> landed/crashed -> brief/win.
   ?shot=start|play|ring|land stages a fixed scene for screenshots;
   ?demo=1 flies the plane with a simple autopilot. */
'use strict';

var canvas, ctx;
var track = null;
var plane = null;
var stats = { total: 0, hit: 0 };
var lastTs = 0;
var bannerText = '', bannerSub = '', bannerUntil = 0;
var stormWarned = false;

function currentMission() { return MISSIONS[G.missionIndex]; }

function startMission(idx) {
  G.missionIndex = idx;
  var m = currentMission();
  track = buildTrack(m);
  plane = newPlane(m);
  stats = missionStats(track);
  G.time = 0;
  G.missionScore = 0;
  stormWarned = false;
  G.state = 'brief';
}

function showBanner(text, sub, secs) {
  bannerText = text; bannerSub = sub || '';
  bannerUntil = G.time + (secs || 2.2);
}

function onRing() {
  G.missionScore += CFG.RING_POINTS;
  G.score += CFG.RING_POINTS;
  AudioSys.chime();
  showBanner('RING! +250', 'Bahan bakar +9', 1.6);
}

function onEvent(kind) {
  if (kind === 'miss') showBanner('RING TERLEWAT', 'Terbang lebih tenang', 1.4);
  if (kind === 'fuel') showBanner('BAHAN BAKAR HABIS', 'Meluncur — cari strip!', 2.5);
  if (kind === 'fast') showBanner('TERLALU CEPAT UNTUK MENDARAT', 'Kurangi throttle', 1.4);
}

// Autopilot: chase the next ring, then line up for the strip.
function autopilot() {
  var ringSeg = nextRingAhead(track, plane.z);
  var tx = 0, tAlt = 8, thr = 0.62;
  if (plane.z > track.finishZ - 6000) {
    // Final approach: a gentle glide slope down to the threshold.
    tAlt = Math.max(0, (track.finishZ - plane.z) / 6000 * 8); thr = 0.30;
  } else if (ringSeg) {
    tx = ringSeg.ring.x * CFG.ROAD_W;
    tAlt = ringSeg.ring.h;
  } else {
    tAlt = 55;
  }
  var steer = clamp((tx - plane.x) / 900, -1, 1);
  var pitch = clamp((tAlt - plane.alt) / 12, -1, 1);
  if (plane.alt < 1 && plane.speed < 3000) pitch = 0;
  plane.throttle = thr;
  return { steer: steer, pitch: pitch, throttleUp: false, throttleDown: false };
}

function finishMission() {
  var m = currentMission();
  var timeBonus = Math.max(0, Math.round((m.par - G.time) * CFG.TIME_BONUS_RATE));
  G.missionScore += CFG.LAND_BONUS + timeBonus;
  G.score += CFG.LAND_BONUS + timeBonus;
  AudioSys.jingle();
  G.state = 'landed';
}

function update(dt) {
  if (G.state !== 'fly') return;
  G.time += dt;
  var input = (G.demo || G.shotMode) ? autopilot() : Input.read();
  updateFlight(plane, track, input, dt, onRing, onEvent);
  AudioSys.update(plane.speed, plane.throttle, true);
  if (plane.storm && !stormWarned) {
    stormWarned = true;
    showBanner('MASUK BADAI', 'Jaga lambung — terbang tenang', 2.5);
  }
  if (plane.landed) { finishMission(); return; }
  if (plane.crashed) {
    AudioSys.thud();
    G.state = 'crashed';
    return;
  }
  if (plane.z >= track.finishZ - 3000 && plane.alt > 2) {
    showBanner('STRIP DI DEPAN', 'Pelan — turun perlahan', 2.0);
  }
}

function render(now) {
  ctx.clearRect(0, 0, CFG.W, CFG.H);
  var horizon = drawSky(ctx, now, plane ? plane.pitch : 0);
  // Base sea below the horizon so the world never shows a void.
  var sea = ctx.createLinearGradient(0, horizon, 0, CFG.H);
  sea.addColorStop(0, CFG.SEA_SHALLOW);
  sea.addColorStop(1, '#081826');
  ctx.fillStyle = sea;
  ctx.fillRect(0, horizon, CFG.W, CFG.H - horizon);
  if (track && plane) {
    drawTrack(ctx, plane, track, horizon);
    // In flight the plane sits in the world; on menu screens it is drawn
    // once, after the card, so it never shows through as a ghost.
    if (G.state === 'fly' || G.state === 'pause') {
      drawAircraft(ctx, plane, now);
    }
  }
  if (G.state === 'fly' || G.state === 'pause') {
    var distKm = Math.max(0, (track.finishZ - plane.z) / 10000);
    drawHUD(ctx, plane, currentMission(), stats, distKm, now);
  }
  if (bannerText && G.time < bannerUntil && G.state === 'fly') {
    banner(ctx, bannerText, bannerSub, '#ffe9a8');
  }
  if (G.state === 'title') {
    screenPanel(ctx, 'SENJA RUN', [
      'Island Sky Courier — terbang di atas lagoon saat senja.',
      '',
      'Terbang melewati ring emas, hemat bahan bakar,',
      'mendarat pelan di strip tujuan. Tiga sortie, satu senja.',
      '',
      '↑ ↓ pitch    ← → belok    SHIFT gas    CTRL rem udara',
      'Mouse juga bisa: gerakkan untuk mengemudi.'
    ], 'Tekan ENTER untuk mulai  ·  M suara');
  } else if (G.state === 'brief') {
    var m = currentMission();
    screenPanel(ctx, m.name, [
      m.sub, '', m.brief, '',
      'Ring: ' + stats.total + '   ·   Par: ' + m.par + ' dtk   ·   Bahan bakar: ' +
        Math.round(m.fuel)
    ], 'ENTER — lepas landas');
  } else if (G.state === 'pause') {
    banner(ctx, 'JEDA', 'P lanjut  ·  R ulangi misi', '#ffe9a8');
  } else if (G.state === 'landed') {
    var m2 = currentMission();
    var last = G.missionIndex >= MISSIONS.length - 1;
    screenPanel(ctx, 'MENDARAT!', [
      m2.name + ' selesai.',
      'Ring ' + plane.ringsHit + '/' + stats.total +
        '   ·   Waktu ' + Math.round(G.time) + ' dtk',
      'Skor misi ' + G.missionScore + '   ·   Skor total ' + G.score
    ], last ? 'ENTER — lihat hasil akhir' : 'ENTER — sortie berikutnya');
  } else if (G.state === 'crashed') {
    screenPanel(ctx, 'JATUH', [
      plane.crashWhy || 'Pesawat jatuh.',
      'Ring ' + plane.ringsHit + '/' + stats.total +
        '   ·   Skor total ' + G.score
    ], 'R — ulangi misi ini');
  } else if (G.state === 'win') {
    screenPanel(ctx, 'SENJA DITAKLUKKAN', [
      'Tiga sortie selesai. Paket sampai, nelayan pulang.',
      'Skor akhir: ' + G.score,
      'Terima kasih sudah terbang bersama Senja Air.'
    ], 'ENTER — terbang lagi dari awal');
  }
  // On menu screens the card covers the middle: draw the aircraft once,
  // smaller, in the card's empty lower half, clear of the text above
  // and the footer below.
  if (G.state === 'title' || G.state === 'brief' || G.state === 'landed' ||
      G.state === 'crashed') {
    drawAircraft(ctx, plane, now, 60, 0.85);
  }
  G.ready = true;
}

function loop(ts) {
  var now = ts / 1000;
  var dt = lastTs ? Math.min(0.05, now - lastTs) : 0.016;
  lastTs = now;
  if (!G.frozen) {
    if (Input.pressed('Enter')) {
      AudioSys.init();
      if (G.state === 'title') startMission(0);
      else if (G.state === 'brief') { G.state = 'fly'; AudioSys.init(); }
      else if (G.state === 'landed') {
        if (G.missionIndex >= MISSIONS.length - 1) G.state = 'win';
        else startMission(G.missionIndex + 1);
      } else if (G.state === 'win') startMission(0);
    }
    if (Input.pressed('KeyP') && G.state === 'fly') G.state = 'pause';
    else if (Input.pressed('KeyP') && G.state === 'pause') G.state = 'fly';
    if (Input.pressed('KeyR') &&
        (G.state === 'crashed' || G.state === 'pause' || G.state === 'fly')) {
      startMission(G.missionIndex);
    }
    if (Input.pressed('KeyM')) {
      AudioSys.muted = !AudioSys.muted;
    }
    update(dt);
  }
  render(now);
  if (!G.frozen) requestAnimationFrame(loop);
  else render(now);
}

// Stage a fixed scene for a screenshot: same render path, no play needed.
function stageShot(mode) {
  G.shotMode = mode;
  startMission(mode === 'land' ? 2 : 0);
  if (mode === 'start') {
    G.state = 'title';
    plane.z = 0; plane.alt = 0; plane.speed = 0;
  } else if (mode === 'play') {
    G.state = 'fly';
    var rings = missionRings(track);
    var mid = rings[Math.floor(rings.length / 2)];
    plane.z = mid.index * CFG.SEG_LEN - 2600;
    plane.alt = 48; plane.speed = 760; plane.throttle = 0.62;
    plane.x = -420;
    G.time = 42;
    showBanner('', '', 0);
  } else if (mode === 'ring') {
    G.state = 'fly';
    var first = missionRings(track)[1];
    plane.z = first.index * CFG.SEG_LEN - 900;
    plane.alt = first.ring.h; plane.speed = 780; plane.throttle = 0.66;
    plane.x = first.ring.x * CFG.ROAD_W;
    G.time = 18;
  } else if (mode === 'land') {
    startMission(0);
    G.state = 'landed';
    plane.z = track.finishZ + 900;
    plane.alt = 0; plane.speed = 900; plane.throttle = 0.2;
    plane.x = 60;
    plane.ringsHit = stats.total;
    G.missionScore = 2450; G.score = 2450; G.time = 132;
  }
  // Let the autopilot settle the scene for a few frames, then freeze it.
  setTimeout(function () { G.frozen = true; }, 1400);
}

function boot() {
  canvas = document.getElementById('game');
  ctx = canvas.getContext('2d');
  Input.init(canvas);
  var q = new URLSearchParams(window.location.search);
  var shot = q.get('shot');
  G.demo = q.get('demo') === '1';
  track = buildTrack(MISSIONS[0]);
  plane = newPlane(MISSIONS[0]);
  stats = missionStats(track);
  G.state = 'title';
  if (shot) stageShot(shot);
  else if (G.demo) { startMission(0); G.state = 'fly'; }
  requestAnimationFrame(loop);
}

window.addEventListener('DOMContentLoaded', boot);
