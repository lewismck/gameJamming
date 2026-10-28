# Bullet Heck

An 80s neon arcade twin-stick space shooter built with vanilla JavaScript and HTML5 Canvas—zero external image or audio assets, statically deployable via Vite.

## Getting Started

```bash
npm install
npm run dev      # Start local dev server (http://localhost:5173)
npm test         # Run Vitest unit & integration test suite
npm run build    # Build production bundle into dist/
```

## Controls

- **Desktop (Keyboard):**
  - **Move:** `W` `A` `S` `D`
  - **Aim & Shoot:** Arrow Keys (`↑` `←` `↓` `→`)
- **Mobile / Touch:**
  - **Left Arcade Stick:** Drag to move
  - **Right Fire Ring:** Drag to aim & fire

## Debug & QA URL Flags

Append any of the following query parameters to the URL (they can be combined, e.g. `?boss&god&debug=fps`):

| Query Parameter | Description |
| :--- | :--- |
| `?debug=fps` | Shows live FPS, average frame time (ms), and active quality tier (`[HIGH]` / `[MED]` / `[LOW]`) in the top-left corner of the canvas. |
| `?gallery` | Launches the interactive **Sprite Gallery** instead of starting the game, displaying all player states, enemies (`Cubert`, `Squiddo`, `Saucy`, `Wormo`, `Bruiser`), bosses (`RIDLEE`, `WAYLAND-UTANI`, `HYDROGEN SONATA`), bullets, power-up capsules, and background sector previews. |
| `?sector=0..5` | Forces the starting background sector (`0`: Neon Nebula, `1`: Synth Grid, `2`: Asteroid Alley, `3`: Circuit City, `4`: Candy Cosmos, `5`: Hyperspace Warp). |
| `?boss` | Spawns a boss immediately when starting a game to test the warning banner, on-canvas boss health bar, and sector clear transition. |
| `?god` | Makes the player invincible to enemy bullets and collisions. |
| `?quality=low\|med\|high` | Locks the rendering quality tier (`high`: 2× DPR / 100% particles; `med`: 1.5× DPR / 65% particles; `low`: 1× DPR / 35% particles / CRT flicker off). When omitted, quality automatically steps down if frame time exceeds 18 ms over 2 seconds. |
| `?debug=director` | Shows the gameplay director panel (run time, difficulty, spawn interval, enemy/bullet counts & peaks, HP, kills, drops & drop rate, health-at-full drops, hits, next boss). Combine with fps via `?debug=fps,director`. |
| `?tune=path:value,...` | Overrides gameplay tuning values from `js/balance.js` without rebuilding, e.g. `?tune=player.maxSpeed:7,spawn.heavyChance:0.4`. Unknown keys are ignored with a console warning. |
