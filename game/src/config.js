/* Senja Run — Island Sky Courier. Tuning, palette and shared constants.
   Golden-hour island courier: fly rings, mind fuel, land on the strip. */
'use strict';

var CFG = {
  W: 1280,
  H: 720,
  SEG_LEN: 200,          // world units per track segment
  DRAW: 110,             // segments drawn ahead of the camera
  ROAD_W: 2100,          // half-width of the flyable corridor, world units
  CAM_DEPTH: 0.84,       // 1 / tan(fov/2)
  CAM_H: 9,              // camera height above the aircraft
  MAX_SPEED: 1200,       // world units / second at full throttle (~6 seg/s)
  CRUISE_SPEED: 760,
  CLIMB_RATE: 26,        // metres / second of altitude change at full pitch
  FUEL_BURN: 0.55,       // fuel units / second at full throttle
  FUEL_RING_BONUS: 9,    // fuel refunded by each ring flown
  RING_POINTS: 250,
  LAND_BONUS: 1000,
  TIME_BONUS_RATE: 4,    // points per second under par
  HULL_MAX: 100,
  FUEL_MAX: 100,
  // Golden-hour palette: dusk sky, teal sea, warm sand, orange livery.
  SKY_TOP: '#2b1b4d',
  SKY_MID: '#b34a6e',
  SKY_LOW: '#ff9a52',
  SUN_CORE: '#ffe9a8',
  SUN_GLOW: '#ff7a3c',
  SEA_DEEP: '#0d3b4d',
  SEA_SHALLOW: '#1d7a7a',
  SAND: '#e8c98f',
  GRASS: '#3f8f4f',
  GRASS_DARK: '#2f6e3e',
  ROCK: '#5d4a63',
  ASPHALT: '#3a3f4a',
  ASPHALT_DARK: '#2e323c',
  LINE: '#ffe9a8',
  RING: '#ffd94d',
  RING_GLOW: '#ff8c1a',
  HUD: '#ffe9a8',
  HUD_DIM: '#ffb877',
  GOOD: '#7dff9a',
  BAD: '#ff5d5d'
};

// Runtime state, shared by every module. Created here, filled by main.js.
var G = {
  state: 'title',        // title | brief | fly | pause | landed | crashed | over | win
  missionIndex: 0,
  time: 0,               // seconds in the current mission
  score: 0,              // total across missions
  missionScore: 0,
  message: '',           // centre-screen banner text
  messageUntil: 0,
  shotMode: null,        // start | play | ring | land (from ?shot=)
  demo: false,           // autopilot, used for screenshots
  frozen: false,         // stop the sim once a screenshot scene is staged
  ready: false           // true once the first frame has rendered
};
