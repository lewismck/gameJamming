# Dungeon Descender

A simple, turn-based chunky pixel-art dungeon crawler. Kill enemies, avoid traps, reach the exit.

Built with vanilla JavaScript and an HTML5 Canvas low-resolution pixel renderer (no external image or audio assets), tested with Vitest, and statically deployable via Vite.

## Getting Started

```bash
npm install
npm run dev      # Start local dev server (http://localhost:5173, LAN enabled)
npm test         # Run the Vitest unit & simulation suite
npm run build    # Build cache-busted production bundle into dist/
npm run preview  # Serve the built dist/ locally
```

## Deploying

`npm run build` emits a cache-busted build into `dist/` where JS and CSS filenames contain content hashes (e.g. `assets/index-BsG-CZAs.js`) referenced relatively (`base: './'`).

Upload the **contents of `dist/`** (not the source directory) to the game's folder under `assets/` on the host. Hashed assets can be cached aggressively; keep `index.html` uncached or short-TTL so new builds take effect immediately.

## Architecture

- **`js/config/`**: All tunables (`balance.js`), animation durations (`timings.js`), and the 16-colour `PALETTE` (`palette.js`).
- **`js/core/`**: Pure, DOM-free game rules, seeded RNG (`mulberry32`), grid/pathfinding/generator, entities, and rule resolvers returning descriptive `GameEvent[]` objects. Verified by `tests/imports.test.js`.
- **`js/app/`**: State machine (`GameController`) with input locking and a cancellable event-playback queue (`Timeline`).
- **`js/render/`**: `160x192` offscreen low-res pixel buffer scaled nearest-neighbour to integer scale (DPR-aware), cached 16×16 string-map sprites, 3-band Bayer-dithered torchlight, particles, bitmap font, beams/fireballs, and on-canvas d20 roll.
- **`js/ui/` & `css/ui.css`**: Semantic HTML HUD, overlays, tooltip, and event-driven game log.

### Extending the Game
- **Add a tile**: Add an entry in `js/core/grid/tiles.js`, add its 16×16 sprite in `js/render/art/sprites/tiles.js` + `js/render/art/tileArt.js`, and cover it in `tests/`.
- **Add an enemy**: Add stats in `js/config/balance.js`, add behaviour in `js/core/entities/enemies/` and register in `registry.js`, add its sprite in `js/render/art/sprites/enemies.js` + `entityArt.js`, and cover it in `tests/enemies.test.js`.

## Debug URL Flags

Append any combination of flags to the URL (e.g. `?seed=42&light=off&debug=grid`):

| Flag | Description |
| :--- | :--- |
| `?seed=<int>` | Forces the run's PRNG seed so dungeons and combat rolls are reproducible. |
| `?god` | Makes the player invincible to all damage. |
| `?depth=<n>` | Starts the run at depth `n` (scales enemy spawn density). |
| `?light=off` | Disables the dithered torchlight darkness overlay. |
| `?debug=grid` | Overlays tile coordinates `(x,y)` on the board. |
| `?gallery` | Displays all 16×16 pixel-art sprites and animations on canvas. |
