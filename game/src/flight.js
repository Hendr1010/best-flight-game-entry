/* Flight model: throttle, pitch and bank over the track, plus fuel,
   hull, rings, storm damage, take-off and landing. Altitude is metres
   above the local ground; lateral x is world units, corridor +/-ROAD_W. */
'use strict';

function newPlane(mission) {
  return {
    z: 0, x: 0, alt: 0, speed: 0,
    throttle: 0.55, pitch: 0, steer: 0, bank: 0,
    heading: 90, fuel: mission.fuel, hull: CFG.HULL_MAX,
    ringsHit: 0, ringsTotal: 0, landed: false, crashed: false,
    crashWhy: '', storm: false
  };
}

function nextRingAhead(track, z) {
  for (var i = 0; i < track.segments.length; i++) {
    var s = track.segments[i];
    if (s.ring && !s.ring.passed && s.index * CFG.SEG_LEN > z) return s;
  }
  return null;
}

function updateFlight(plane, track, input, dt, onRing, onEvent) {
  var seg = track.segmentAt(plane.z);
  var ground = seg.y;

  // --- throttle & speed -------------------------------------------------
  if (input.throttleUp) plane.throttle = clamp(plane.throttle + dt * 0.7, 0, 1);
  if (input.throttleDown) plane.throttle = clamp(plane.throttle - dt * 0.7, 0, 1);
  var targetSpeed = plane.throttle * CFG.MAX_SPEED;
  var accel = targetSpeed > plane.speed ? 900 : 1200;
  plane.speed += clamp(targetSpeed - plane.speed, -accel * dt, accel * dt);
  if (plane.speed < 0) plane.speed = 0;

  // --- steering, banking, heading ---------------------------------------
  plane.steer = input.steer;
  plane.bank = lerp(plane.bank, plane.steer, clamp(dt * 5, 0, 1));
  plane.x += plane.steer * 1050 * dt * (0.35 + 0.65 * plane.speed / CFG.MAX_SPEED);
  plane.x = clamp(plane.x, -CFG.ROAD_W * 1.15, CFG.ROAD_W * 1.15);
  plane.heading += (plane.steer * 0.9 + seg.curve * 1.4) *
    (plane.speed / CFG.MAX_SPEED) * dt * 6;
  plane.heading = ((plane.heading % 360) + 360) % 360;

  // --- pitch & altitude ---------------------------------------------------
  plane.pitch = input.pitch;
  var canFly = plane.speed > 480;
  var climb = plane.pitch * CFG.CLIMB_RATE;
  if (plane.throttle < 0.25) climb -= (0.25 - plane.throttle) * 90;
  if (canFly || plane.alt > 0) plane.alt += climb * dt;
  if (plane.alt < 0) plane.alt = 0;
  if (plane.alt > 170) plane.alt = 170;

  // --- advance -------------------------------------------------------------
  plane.z += plane.speed * dt;

  // --- fuel ------------------------------------------------------------------
  plane.fuel -= plane.throttle * CFG.FUEL_BURN * dt *
    (1 + 0.35 * plane.speed / CFG.MAX_SPEED);
  if (plane.fuel <= 0) {
    plane.fuel = 0;
    plane.throttle = 0;
    onEvent('fuel');
  }

  // --- storm -------------------------------------------------------------------
  // Only the high cloud band bites: ducking under it (alt < 25) is safe,
  // but the rings up there are worth the risk.
  plane.storm = !!seg.storm && plane.alt > 25;
  if (plane.storm) {
    plane.hull -= 1.4 * dt;
    plane.x += (Math.random() - 0.5) * 320 * dt;
    if (plane.hull <= 0) {
      plane.hull = 0;
      plane.crashed = true;
      plane.crashWhy = 'Lambung hancur di dalam badai.';
    }
  }

  // --- rings ----------------------------------------------------------------------
  for (var i = 0; i < track.segments.length; i++) {
    var s = track.segments[i];
    if (!s.ring || s.ring.passed) continue;
    var rz = s.index * CFG.SEG_LEN;
    if (plane.z >= rz && plane.z - plane.speed * dt < rz + CFG.SEG_LEN) {
      s.ring.passed = true;
      var dx = plane.x - s.ring.x * CFG.ROAD_W;
      var dy = (ground + plane.alt) - (s.y + s.ring.h);
      if (Math.abs(dx) < s.ring.r * 0.9 && Math.abs(dy) < 24) {
        s.ring.hit = true;
        plane.ringsHit++;
        plane.fuel = clamp(plane.fuel + CFG.FUEL_RING_BONUS, 0, CFG.FUEL_MAX);
        onRing(s.ring);
      } else {
        onEvent('miss');
      }
    }
  }

  // --- ground contact -------------------------------------------------------------
  var onRunway = seg.type === 'runway';
  var inLandingZone = plane.z >= track.finishZ;
  if (plane.alt <= 0.5 && !onRunway && plane.speed > 400) {
    plane.crashed = true;
    plane.crashWhy = ground > 4 ?
      'Menabrak bukit pulau.' : 'Mendarat darurat di laut.';
  }
  if (plane.alt <= 0.5 && onRunway && inLandingZone && plane.speed < 750 &&
      Math.abs(plane.x) < 750) {
    plane.landed = true;
  }
  if (plane.alt <= 0.5 && onRunway && inLandingZone && plane.speed >= 750) {
    onEvent('fast');
  }
  if (plane.z >= track.length - 400 && !plane.landed) {
    plane.crashed = true;
    plane.crashWhy = 'Melewati ujung strip tanpa mendarat.';
  }
}
