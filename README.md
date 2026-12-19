# Starwake · Afterlight

[Play Starwake](https://play.supercomputerconsulting.com/games/starwake/) or save [Starwake.html](Starwake.html) and open it locally in a modern browser. The standalone game includes all code, graphics and six original instrumental hip-hop tracks. Audio begins on interaction.

![Starwake Afterlight key art](art/afterlight.webp)

## Choose a flight

- **Free flight** lets you explore procedural sectors, collect gold shards, mine asteroids, clear contracts and hunt the Warden. Fly through blue gates to jump sectors. Green pickups repair your hull and recharge shields.
- **Campaign** follows the evacuation fleet through six chapters. Reconnect the relay network, guard a freighter, rescue survivors and take on Monarch, Hydra and Eclipse. Completed chapters can be replayed for a faster time.
- **Beat Run** gives you 26 beats to cross eight rings. A ring refreshes boost and crossing on the beat earns extra shards. Your first win unlocks an escort drone.
- **Fleet bay** lets you replace the starter Interceptor with a fast Kestrel, a heavily armored Bastion or a guided-missile Mirage. Your upgrades transfer between ships.

## Pilot guide

| Action | Keyboard and mouse | Touch |
| --- | --- | --- |
| Fly | WASD or arrows | Move stick |
| Shoot | Hold the mouse to aim or F for auto-aim | Hold the crosshair for auto-aim or drag to aim manually |
| Boost and ram | Space | Lightning |
| Pulse | E | Shockwave |
| Map and waypoints | M in free flight | Tap radar |
| Upgrades and repairs | U | Tap the double chevron |
| Fleet bay | L | Main menu or pause |
| Beat Run | B in free flight | Main menu or pause |
| Radio | R to choose, N for next, V to mute | Tap the equalizer or skip button |
| Settings | O | Gear or pause menu |
| Pilot log | I | Pilot badge or pause menu |
| Pause | Escape | Pause button |

Use pulse on the beat for extra range and damage. Pulse also clears mines and shockwaves within reach. Settings include difficulty, automatic fire, graphics quality, motion, camera shake and left-handed touch controls.

## Your save

The browser stores your sector, ships, upgrades, campaign records, race results, medals and settings locally where available. Reopening starts at the sector entrance. In-progress missions and races restart. A second checkpoint can recover a damaged save. The game recognizes the original Starwake save at the same browser location.

Use **Settings → Export save** to transfer a JSON file to another device or browser. **Import save** shows a review before replacing your current progress. Online and local copies use separate storage.

## Build and test

Run `node build.cjs` to produce the single-file game. The build enforces a minimum of 164 KiB (167,936 bytes). Run `node test.cjs` for reproducibility, game logic, world streaming, combat, loadout and campaign checks. Both scripts use only Node.js built-ins.

See [art provenance](art/PROVENANCE.md) for the original menu illustration. Flight graphics are drawn procedurally and audio is synthesized with Web Audio.

With Playwright and Chromium installed, run `node test-mobile.cjs` for touch steering, simultaneous fire, release, cancellation and menu scrolling. Set `CHROMIUM_CHANNEL=msedge` to use an installed copy of Edge.
