# DARKANOID // Model DK-84

A retro neon-noir arcade block-breaker built around the theme of **"a dark cabinet in the dingiest corner of the arcade."**

## Features

- **Upright Arcade Cabinet Shell:** Backlit flickering `DARKANOID` marquee with a stuttering neon letter, scuffed bezel with corner screws, CRT scanlines, vignette, glass glare, rolling refresh bar, and subtle phosphor burn-in.
- **Mobile-First Control Deck & Relative Touch Input:**
  - Full-bleed `100dvh` layout with safe-area support.
  - **Relative touch drag** (`1.6×` gain) anywhere on the control deck or screen so your thumb never covers the paddle or ball.
  - Physical-style `◀ AIM` / `FIRE LAUNCH` / `AIM ▶` arcade buttons appear in the bottom deck during ball serve, plus swipe-up to launch.
  - Simultaneous support for desktop mouse (absolute tracking) and keyboard (`←`/`→`, `A`/`D`, `Space`, `P`/`Esc`).
- **Arcade Cabinet Screen Flow:**
  - **Attract Mode:** Live AI-piloted demo game behind the title screen + top-3 high-score ticker, cycling with the high-score table when idle.
  - **Select Mode:** `NORMAL` (`1.0×`), `FAST` (`1.4×`), and `HARDCORE` (`1.4×` + narrow hazard paddle).
  - **Auto-Pause:** Automatically pauses on tab switch or window blur with a tap-to-resume overlay.
  - **Shared Top-10 High Scores & 3-Letter Initials Entry:** Stored in `localStorage` with difficulty tags (`NRM` / `FST` / `HC`).
- **Gameplay Visuals & Personality:**
  - **VAUS Capsule Paddle:** Reactive pixel LED eyes on the center visor that track the nearest ball, blink, wince (`> <`) when losing a life, and celebrate (`^ ^`) on 10+ combos.
  - **Phosphor Ball:** Fading afterimage trail that heats from phosphor-mint → cyan → amber → magenta as your combo climbs, plus a dotted ghost-ball aim preview.
  - **Bevelled Bricks & Pixel Specials:** Pre-rendered offscreen brick sprites (`SpriteCache`), procedural pixel-art icons for Bomb, +1UP Heart, Bonus Coin, and Multiball, plus nervous side-glancing eyes on the last ≤ 4 roaming bricks.

## Development

```bash
npm install
npm run dev      # Start Vite dev server (LAN-enabled via --host)
npm test         # Run Vitest unit & DOM test suites
npm run build    # Build production bundle into dist/
```
