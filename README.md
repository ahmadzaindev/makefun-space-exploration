# VOIDWARD — Deep Space Artifact Survey

A complete, single-file, fully-offline space exploration game. Built as an entry for the make.fun bounty **"Make the best space exploration game"**.

**The mission:** A century ago the survey fleet *Meridian Dawn* vanished, scattering five artifacts across the Meridian Reach. You pilot the last survey ship, the KV-1 *Wanderer*. Chart eight worlds, land on alien soil, recover every artifact — and bring them home to Meridian Station before your hull or fuel gives out.

## Play

Open `game/index.html` in any modern browser — it runs offline from `file://` with zero network requests. No build step needed to play; the built game is committed in `game/`.

### Controls

| Action | Keys |
| --- | --- |
| Thrust | `W` / `↑` / hold Mouse (`Space` works too) |
| Steer | Mouse aim, or `A`/`D` / `←`/`→` |
| Brake | `S` / `↓` |
| Boost | `Shift` (drains energy) |
| Land / dock / board / take off | `E` |
| Scan planet | `F` (10 energy) |
| Planet chart | `Tab` — click a world to set a target |
| Zoom | Mouse wheel |
| Emergency tow | `T` (out of fuel only, 2 uses, −250 score) |
| Pause / mute / restart | `P` / `M` / `R` |
| On a planet surface | `A`/`D` drive rover · `Shift` boost · `E` take off |

### How to win (and lose)

- **Win:** recover all **5 artifacts** (land on the worlds that hide them — scan with `F` to find which), then dock at Meridian Station. Final score includes time, hull and fuel bonuses, with an S/A/B/C surveyor rating.
- **Lose:** hull reaches 0 (collisions, lava/radiation vents, Umbriel's radiation shadow), or you drift fuel-less with no emergency tow left.
- Manage **fuel** (thrust), **energy** (boost + scans, solar-recharged) and **hull**. Refuel and repair free at the station; harvest fuel crystals on surfaces and grab canisters in space.
- Bonus discoveries: board the derelict **SS Meridian Dawn** in the asteroid field, and find the hidden cache on Umbriel.

## Features

- Free-flight exploration of a 7000-unit star system with 8 procedurally painted planets (ocean, lava, ice, ringed giant, crystal, iron, desert, shadow)
- Planet landings with a driveable rover, ruins, fuel crystals and hazard vents
- Discovery log, planet chart with targets, live radar minimap, edge-of-screen navigation arrows
- Solar flares, asteroid collisions, radiation zones, stranded/tow rescue mechanic
- Procedural Canvas 2D art (parallax starfields, nebulae, gradient planets with rings, particles) and WebAudio synth sound — no asset files
- Title, pause, victory (score breakdown + rating) and defeat screens

## Build

Requires Node ≥ 22.18 (or 24). The build is a single TypeScript file using only erasable syntax:

```bash
node main.ts        # writes game/index.html + game/dossier.json from src/index.html
```

`main.ts` also verifies the output stays fully offline (no external references, no network APIs) and fails the build otherwise.

Screenshots in `screenshots/` are genuine headless-Chromium captures of the built game (`node tools/screenshots.mjs`, uses the game's `?stage=` hooks to reach representative gameplay states).

## Project layout

```
main.ts            build entry — writes game/ (Node 22+, no dependencies)
src/index.html     game source (single-file HTML/CSS/JS)
game/index.html    built game (committed, ready to play)
game/dossier.json  entry metadata written by the build
screenshots/       4 gameplay captures (star map, landing, HUD/log, artifact)
tools/             screenshot capture script (Playwright)
vendor/            reserved for the make.fun kit file (added by coordinator)
LICENSE            MIT
```

## License

MIT © 2026 Ahmad Zain. All art and sound are generated procedurally at runtime; the game contains no third-party assets.
