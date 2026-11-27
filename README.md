# Senja Run — Island Sky Courier

[![make.fun best-flight-game-20261126-0057](https://make.fun/badge/best-flight-game-20261126-0057.svg)](https://make.fun/bounty/best-flight-game-20261126-0057)
[![Rank](https://make.fun/badge/best-flight-game-20261126-0057/Hendr1010/best-flight-game-entry/rank.svg)](https://make.fun/bounty/best-flight-game-20261126-0057)
[![Reward](https://make.fun/badge/best-flight-game-20261126-0057/Hendr1010/best-flight-game-entry/reward.svg)](https://make.fun/bounty/best-flight-game-20261126-0057)

A golden-hour flight game: fly the Senja Air prop plane across a lagoon
of volcanic islands at sunset, thread the glowing rings, watch your fuel,
and put her down gently on the destination strip.

Three sorties, three different jobs: a calm ring run, a long island-hop
delivery on tight fuel, and a storm rescue where the cloud band eats your
hull unless you duck under it. The chase view, the lit instruments and the
runway ahead are all drawn live by the game's own code — no images, no
libraries, just canvas.

## Play it

```sh
node serve.ts
```

Open http://localhost:8080.

## Controls

- **↑ / ↓ or W / S** — pitch (climb / descend)
- **← / → or A / D** — bank and turn
- **Shift** — throttle up, **Ctrl** — throttle down
- **Mouse** — move to steer and pitch, hold click for throttle boost
- **P** — pause, **R** — restart the sortie, **M** — mute

Fly through a gold ring for +250 points and +7 fuel. Land slow and
centred on the destination strip for +1000 plus a time bonus. Touch
water or a hillside at speed, run out of fuel away from a strip, or let
the storm eat your hull, and the sortie is over.

## How it is built

- `game/src/config.js` — tuning and the golden-hour palette
- `game/src/random.js` — seeded random numbers
- `game/src/track.js` — the lagoon, islands and rings
- `game/src/missions.js` — the three sorties
- `game/src/flight.js` — throttle, pitch, fuel, hull, landings
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — procedural engine, chimes and thuds (Web Audio)
- `game/src/render.js` — sky, sea, track and rings (pseudo-3D)
- `game/src/hud.js` — the aircraft, instruments and screens
- `game/src/main.js` — states, loop, autopilot and screenshot scenes

`main.ts` hands the game in: it copies `game/` and `screenshots/` and
writes `dossier.json` with `vendor/makefun-game.ts`.
