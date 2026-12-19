# Cypherwing

A 3D rail shooter in one HTML file, built with three.js. You fly a boombox-styled starfighter through five tracks of a live hip-hop soundtrack. The chase camera sits behind your ship; hold **aim** and the view drops inside the cockpit, where you paint targets for a homing volley.

Cypherwing is a sibling of [Cosmic Cypher](../../tree/cosmic-cypher) and reuses its procedural beat engine: every drum hit, bassline and melody is synthesized in the browser, and your weapons and the enemies fire in time with the music.

## The tracks

| # | Track | Style | Boss |
|---|-------|-------|------|
| 1 | Boom Bap Belt — asteroids over a ringed gas giant | Boom bap | Dead Air, a battleship with twin turntables |
| 2 | Lo-Fi Lagoon — low flight over a sunset sea | Lo-fi | The Lo-Fi Leviathan, a mechanical manta |
| 3 | Trap Nebula — a fleet battle through neon gas | Trap | Triple Threat, a serpent (all-range arena) |
| 4 | G-Funk Boulevard — a neon city at night | G-funk | The Bouncer, a hydraulic lowrider tank |
| 5 | Sector of Silence — the Mute's fortress trench | Drill | The Mute (all-range arena) |

## How it plays

- Lasers fire on the beat (8th notes, 16ths during the drop). Pick up cassettes for twin and hyper lasers; scrape a wing on the scenery and you lose a speaker pod and the upgrade.
- **Cockpit view:** hold aim, hold fire to lock up to 4 targets (6–8 with upgrades), release to launch a volley that plays as a melody. Multi-kills give bonus hits.
- **Spin** deflects bullets; spin on the beat for a Perfect Spin shockwave.
- **Boost / brake** share one meter. **Bass bombs** clear everything nearby.
- Kills fill **Hype**. Drop the beat for 8 bars of double damage and double-time fire.
- Fly through record rings to repair your shield; three gold records raise its maximum.
- Two wingmates fly with you. When one calls for help, shoot the raider on their tail before they have to bail.
- Each track has a checkpoint halfway. Hits earn medals and bars to spend in the hangar on upgrades, two more ships and five paint jobs.

## Controls

| | Keyboard and mouse | Touch | Gamepad |
|---|---|---|---|
| Fly | Mouse (or WASD / arrows) | Drag on the left half | Left stick |
| Fire | Hold left click (or J / Z) | FIRE (auto-fire in the chase view) | RT |
| Cockpit view | Hold right click or K; C toggles | AIM toggles | LT |
| Boost / brake | Space / Shift | BOOST / BRAKE | A / B |
| Spin | Q / E | SPIN | LB / RB |
| Bass bomb | B | BOMB | Y |
| Drop the beat | X | DROP | X |
| Pause | Esc / P | Pause button | Start |

## Build

```
python3 build.py
```

This writes `index.html`. Only the Python standard library is needed. Source files are in `src/` and are concatenated in order; fonts in `fonts/` are embedded as base64.

## Credits

- [three.js](https://threejs.org) r128 (MIT), loaded from cdnjs.
- Simplex noise for the GPU skies: webgl-noise by Ian McEwan, Ashima Arts (MIT).
- Fonts: Bungee, Permanent Marker and Chakra Petch (SIL Open Font License; see `fonts/`).
- All ships, enemies, bosses, worlds and music are generated procedurally in code.
