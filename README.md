# LANTERN RUN — Night Courier of the Ember Isles

[![make.fun](https://make.fun/badge/best-flight-game-20261126-0057.svg)](https://make.fun/c/best-flight-game-20261126-0057)
[![rank](https://make.fun/badge/best-flight-game-20261126-0057/jonjet155/lantern-run-flight-game/rank.svg)](https://make.fun/c/best-flight-game-20261126-0057)
[![reward](https://make.fun/badge/best-flight-game-20261126-0057/jonjet155/lantern-run-flight-game/reward.svg)](https://make.fun/c/best-flight-game-20261126-0057)

A flight game for the [make.fun best-flight-game-20261126-0057](https://make.fun/c/best-flight-game-20261126-0057) bounty. You are the night courier of the Ember Isles: an amphibious plane delivering lanterns and mail between six lit islands during the lantern festival — seven nights, three of them storm nights.

## The juicy bit

Fly **low under the lantern canopy** and thread the golden rings: each ring chains a boost and a bigger score. Climb **above the mist line (260 m)** and you lose the lantern light — and burn fuel far faster. Low is fast and scored; high is safe and wasteful. Fuel only refills at lit docks, so a short cut through a storm is a real decision.

## Structure

- **7 nights** with different goals: letters, fragile glass lanterns, storm medicine, a timed cake dash, firework shells in a gale, a high instrument-only route, and a grand finale
- **6 island routes** (Ember Quay, Lantern Rock, Moth Cove, Bell Strand, Foxlight Isle, Candle Head)
- **8 cargo types**, two of them fragile — glass lanterns and firework shells break on hard landings
- **12 upgrades** (landing lights, long-range tank, storm wings, soft pontoons, storm sails, brass compass, dock radio, cabin heater, reinforced hull, fast propeller, cargo net, night goggles)
- **3 storm nights** (boss-equivalent): lightning, rain, crosswind gusts
- **3 planes**: Dawn Skiff (balanced amphibian), Gull Biplane (fast, thirsty), Ember Flying Boat (slow, huge tank)

Landings are scored Pilotwings-style: **accuracy 50 / time 20 / angle 20 / centreline 10** — 230+ earns PERFECT LANDING.

## How to play

| Key | Action |
| --- | --- |
| Up / W | Climb |
| Down / S | Descend |
| Right / D | Throttle up |
| Left / A | Throttle down |
| Space | Flare / airbrake |
| M | Mute |
| Enter | Start / continue |

Mouse clicks work on menus. The HUD shows speed (bottom-left), altitude (bottom-right), a heading strip (top-centre), fuel + throttle (bottom-centre), the objective "ISLE n/6 — distance" (top-left) with a target arrow, and a bank gauge by the plane.

## Run it

```sh
node serve.ts
# open http://localhost:8080/ in desktop Chrome
```

Screenshots are staged from real gameplay: `?shot=start` (mission map), `?shot=play` (mid-flight), `?shot=end` (perfect landing), `?shot=storm` (storm night). The autopilot flies a fixed-seed run into each state and sets `window.__shotReady`.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library. It runs twice with identical bytes.

## Tech

Plain 2D canvas, ES modules, no libraries, no network requests, no audio files (all sound is synthesized with WebAudio). Source is split by job: `config`, `random`, `input`, `flight`, `terrain`, `lanterns`, `missions`, `weather`, `particles`, `audio`, `hud`, `render`, `shots`, `main`.
