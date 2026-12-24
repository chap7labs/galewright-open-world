# GALEWRIGHT

[![make.fun bounty](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/chap7labs/galewright-open-world/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/chap7labs/galewright-open-world/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)

> **The fast lane you open is the calm you leave behind.**  
> *The world does not give you more wind. It gives you the wind you take from somewhere else.*

Built by **@chap7labs** for [`best-open-world-game-20261224-0000`](https://make.fun/bounty/best-open-world-game-20261224-0000). An offline 3D wind-shaping open-world game built for desktop Chrome using vendored `three.module.min.js` with zero network requests and no build step.

## Core World Law
Four interactive brass Wind Towers redistribute a single conserved steppe wind budget (**124 KT** across **Red-Rock Canyon**, **Golden Grass Steppe**, **Pale Salt Flats**, and **Highland Pine Mesas**). Turning any tower strengthens one regional corridor into a **Fast Lane** while draining another into a **Lee Zone (Calm Debt)**. One authoritative simulation (`game/js/windField.js`) drives skiff physics, 3D wind ribbons, bending steppe grass, Lee Zone basin tint, procedural audio, the 3-way route choice card, and the 1:1 Wind Atlas.

## Controls
- `W A S D` / Arrow keys — Sail land-skiff or move explorer on foot
- `F` — Dismount to foot traversal / Remount anchored skiff
- `E` — Turn nearby Wind Tower brass wheel (or trim sail right when sailing)
- `Q` — Trim sail left
- `Space` — Jump / climb on foot (`Shift` to sprint)
- `M` — Toggle 1:1 Wind Atlas & Expedition Chronicle
- `1` / `2` / `3` — Select live route option on the Route Choice Card
- Mouse drag — Orbit adventure camera

## Local Run & Determinism Check
```bash
node serve.ts --port 8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Architecture (`game/js/`)
- `worldData.js` — 4 regions, 12 horizon landmarks, 4 Wind Towers, 12 unmarked discoveries, 14 tasks across 3 archetypes
- `windField.js` — conserved wind redistribution, `sampleWindAt`, Lee Zone debt, ribbon paths
- `windTower.js` — interactive tower rotation, before/after impact previews, animation
- `skiffPhysics.js` — wind-angle sail aerodynamics, heel/tilt, terrain friction, wake
- `footTraversal.js` — dismount/remount, spiral tower ramps, tower wheel interaction
- `discoverySystem.js` — unmarked environmental clues (smoke plumes, red streamers, circling birds)
- `taskSystem.js` — Wind-Shaping, Express Wind-Courier, and Unmarked Horizon Survey tasks
- `worldMap.js` — single-source-of-truth 1:1 minimap and Wind Atlas renderer
- `cameraController.js` — low-horizon adventure chase camera and shoulder cam
- `worldRenderer.js` — illustrated warm steppe Three.js renderer, landmarks, grass, ribbons, skiff, explorer
- `windAudio.js` — procedural Web Audio wind bed, sail snap, brass tower ratchet, chime
- `gameUI.js` — compact warm-parchment HUD, Route Choice Card, shift banner, discovery toast, Atlas modal
- `main.js` — loop, input bindings, `?shot=1..4` deterministic live capture states
