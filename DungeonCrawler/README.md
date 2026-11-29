# Dungeon Descender

A simple, turn based dungeon crawler. Kill enemies, avoid traps, reach the exit.

Built with vanilla JavaScript and HTML5 Canvas. There are no image or audio assets, and it's statically deployable via Vite.

## Getting Started

```bash
npm install
npm run dev      # Start local dev server (http://localhost:5173, LAN enabled)
npm test         # Run the Vitest suite
npm run build    # Build production bundle into dist/
npm run preview  # Serve the built dist/ locally
```

## Deploying

`npm run build` writes a cache-busted build to `dist/`. JS and CSS get content-hashed names such as `assets/index-Ab12Cd.js`, and paths are relative (`base: './'`).

Upload the **contents of `dist/`** (not the source folder) to the game's folder under the site's assets.
Hashed assets can be cached for a long time, but `index.html` should not be cached for long.
