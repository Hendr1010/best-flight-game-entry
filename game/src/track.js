/* Track builder: a chain of segments from the home strip, across the
   lagoon and its islands, to the destination strip. Each segment knows
   its curve, its ground height, its surface, and any ring or storm. */
'use strict';

function buildTrack(mission) {
  var rng = makeRng(mission.seed);
  var segs = [];
  var y = 0;

  function addSeg(curve, dy, type, opts) {
    var s = {
      index: segs.length,
      curve: curve,
      y: y,
      type: type,               // 'runway' | 'sea' | 'island'
      sprites: [],
      ring: null,
      storm: false
    };
    if (opts) {
      if (opts.sprites) s.sprites = opts.sprites;
      if (opts.ring) s.ring = opts.ring;
      if (opts.storm) s.storm = true;
    }
    segs.push(s);
    y += dy;
  }

  // A section of n segments: curve eases in, holds, eases out; the ground
  // height eases from the current y to y + dy across the whole section.
  function section(n, curve, dy, type, storm) {
    var y0 = y;
    for (var i = 0; i < n; i++) {
      var t = (i + 1) / n;
      var c = curve * Math.sin(Math.PI * clamp(t, 0, 1) * 0.5) *
        (t < 0.5 ? (t * 2) : 1);
      // Curve peaks mid-section then holds: simpler, stable shape.
      c = curve * (t < 0.25 ? t * 4 : 1) * (t > 0.85 ? (1 - t) / 0.15 : 1);
      var target = easeInOut(y0, y0 + dy, t);
      var step = target - y;
      var opts = { storm: !!storm };
      if (type === 'island' && rng() < 0.22) {
        opts.sprites = [{ kind: rng() < 0.6 ? 'palm' : 'hut',
          x: (rng() < 0.5 ? -1 : 1) * (1.4 + rng() * 1.6) }];
      }
      if (type === 'sea' && rng() < 0.10) {
        opts.sprites = [{ kind: 'buoy', x: (rng() < 0.5 ? -1 : 1) * (1.2 + rng() * 1.4) }];
      }
      addSeg(c, step, type, opts);
    }
  }

  // Home strip: flat runway, windsocks on both sides.
  for (var i = 0; i < 10; i++) {
    addSeg(0, 0, 'runway', { sprites: [
      { kind: 'sock', x: -1.5 }, { kind: 'sock', x: 1.5 }
    ]});
  }
  // Lagoon legs between islands. Curves stay gentle so the strip ahead
  // is always visible; islands rise and fall under the flight path.
  var legs = mission.legs;
  for (var l = 0; l < legs.length; l++) {
    var leg = legs[l];
    // Sea legs ease back down to sea level; islands rise out of the water.
    section(leg.sea, leg.curve, -y, 'sea', leg.storm);
    section(leg.isle, leg.curve * 0.6, leg.rise, 'island', leg.storm);
  }
  // Rings: one every 16 segments along the route, never on a runway.
  var lastRingIdx = segs.length - 12 - 8;
  for (var ri = 18; ri <= lastRingIdx; ri += 16) {
    var rs = segs[ri];
    if (rs.type === 'runway') continue;
    rs.ring = {
      x: (rng() - 0.5) * 1.1,   // corridor units; world x = x * ROAD_W
      h: 34 + rng() * 46,      // metres above the local ground
      r: 250 + rng() * 70,     // world-unit radius of the glowing ring
      hit: false,
      passed: false
    };
  }
  // Final approach over the sea, then the destination strip on a flat top.
  section(26, 0, -y * 0.0 + (mission.destY - y), 'sea', false);
  // Ease the ground to the destination height over the last sea stretch.
  for (var j = 0; j < 12; j++) {
    addSeg(0, 0, 'runway', { sprites: [
      { kind: 'sock', x: -1.5 }, { kind: 'sock', x: 1.5 }
    ]});
  }
  // Ground height at a distance z: the track's own elevation there.
  function groundAt(z) {
    var idx = clamp(Math.floor(z / CFG.SEG_LEN), 0, segs.length - 1);
    return segs[idx].y;
  }
  function segmentAt(z) {
    return segs[clamp(Math.floor(z / CFG.SEG_LEN), 0, segs.length - 1)];
  }
  return {
    segments: segs,
    length: segs.length * CFG.SEG_LEN,
    finishZ: (segs.length - 12) * CFG.SEG_LEN,
    groundAt: groundAt,
    segmentAt: segmentAt
  };
}
