/* Seeded random numbers (mulberry32) so every mission and every
   screenshot renders the same world from the same seed. */
'use strict';

function makeRng(seed) {
  var a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
function lerp(a, b, t) { return a + (b - a) * t; }
// Smooth step in/out, used for hills and curves so the track never kinks.
function easeInOut(a, b, t) {
  var u = t * t * (3 - 2 * t);
  return a + (b - a) * u;
}
function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }
