/* Missions: three sorties with different goals, fuel and weather.
   1 Ring Run — learn the sky, generous fuel.
   2 Island Hop — deliver the parcel, tighter fuel, longer legs.
   3 Storm Rescue — fly the squall line, pick up the castaway, land. */
'use strict';

var MISSIONS = [
  {
    name: 'Sortie 1 — Ring Run',
    sub: 'Latihan pagi di atas lagoon: terbang melewati 9 ring emas.',
    seed: 1187,
    fuel: 100,
    par: 75,
    destY: 0,
    legs: [
      { sea: 34, isle: 26, curve: 0.6, rise: 26, storm: false },
      { sea: 30, isle: 24, curve: -0.8, rise: 18, storm: false },
      { sea: 30, isle: 22, curve: 0.4, rise: 30, storm: false }
    ],
    brief: 'Lepas landas dari strip, ikuti ring emas, hemat bahan bakar. ' +
      'Setiap ring menambah bahan bakar dan 250 poin. Mendarat pelan di strip tujuan.'
  },
  {
    name: 'Sortie 2 — Island Hop',
    sub: 'Antar paket ke pulau jauh: 14 ring, bahan bakar pas-pasan.',
    seed: 2403,
    fuel: 88,
    par: 100,
    destY: 0,
    legs: [
      { sea: 40, isle: 26, curve: -0.7, rise: 34, storm: false },
      { sea: 38, isle: 28, curve: 0.9, rise: 22, storm: false },
      { sea: 36, isle: 24, curve: -0.5, rise: 40, storm: false },
      { sea: 34, isle: 22, curve: 0.5, rise: 16, storm: false }
    ],
    brief: 'Paket harus sampai sebelum senja habis. Terbang rendah dan ' +
      'cepat itu boros — jaga throttle di hijau, ambil semua ring.'
  },
  {
    name: 'Sortie 3 — Storm Rescue',
    sub: 'Badai di garis depan: 14 ring di dalam awan, lalu jemput korban.',
    seed: 3511,
    fuel: 95,
    par: 105,
    destY: 0,
    legs: [
      { sea: 36, isle: 24, curve: 0.6, rise: 28, storm: false },
      { sea: 44, isle: 26, curve: -0.9, rise: 24, storm: true },
      { sea: 40, isle: 26, curve: 0.7, rise: 34, storm: true },
      { sea: 30, isle: 20, curve: -0.4, rise: 12, storm: false }
    ],
    brief: 'Nelayan terdampar di pulau badai. Di dalam awan, jarak pandang ' +
      'jatuh dan turbulensi mengguncang — lambungmu terkikis. Terbang ' +
      'tenang, tembus ring, mendarat, bawa dia pulang.'
  }
];

function missionRings(track) {
  var rings = [];
  for (var i = 0; i < track.segments.length; i++) {
    if (track.segments[i].ring) rings.push(track.segments[i]);
  }
  return rings;
}

function missionStats(track) {
  var rings = missionRings(track);
  return { total: rings.length, hit: 0 };
}
