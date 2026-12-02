import { TILE } from '../../core/grid/tiles.js';
import { isFireTileActive } from '../../core/rules/environment.js';
import { FRAME_PX, TILE_PX, LOGICAL_W, LOGICAL_H } from '../layout.js';
import { makeOffscreenCanvas } from '../spriteCache.js';

// Normalized 4x4 Bayer threshold matrix in [-0.14, +0.14]
const BAYER4 = [
    -0.14, 0.04, -0.1, 0.08,
    0.1, -0.04, 0.14, -0.02,
    -0.08, 0.12, -0.12, 0.06,
    0.06, -0.06, 0.02, -0.04,
];

// Little-endian ABGR packed colour for PALETTE.ink (#140c1c -> R=20,G=12,B=28)
const INK_R = 20;
const INK_G = 12;
const INK_B = 28;
const packInk = (alpha) => ((alpha << 24) | (INK_B << 16) | (INK_G << 8) | INK_R) >>> 0;
const BAND_PACKED = [0, packInk(46), packInk(92), packInk(142)];

/**
 * Stepped 3-band 4x4 Bayer-dithered torchlight overlay.
 * Keeps a guaranteed ambient minimum so enemies and hazards stay legible.
 */
export class LightingLayer {
    constructor() {
        this.canvas = makeOffscreenCanvas(LOGICAL_W, LOGICAL_H);
        this.ctx = this.canvas.getContext('2d');
        this.imageData =
            this.ctx && typeof this.ctx.createImageData === 'function'
                ? this.ctx.createImageData(LOGICAL_W, LOGICAL_H)
                : null;
        this.pixels = this.imageData ? new Uint32Array(this.imageData.data.buffer) : null;
    }

    draw(targetCtx, { grid, player, enemies, projectiles, timeMs, turnNumber = 0 }) {
        if (!this.pixels || !this.imageData) return;

        const flicker = Math.sin(timeMs / 130) * 1.4 + Math.sin(timeMs / 79) * 0.9;
        const lights = [
            {
                px: FRAME_PX + player.x * TILE_PX + 8,
                py: FRAME_PX + player.y * TILE_PX + 8,
                r: 56 + flicker,
            },
        ];

        for (let y = 0; y < grid.rows; y++) {
            for (let x = 0; x < grid.cols; x++) {
                const t = grid.get(x, y);
                if (t.type === TILE.FIRE_PIT) {
                    const active = isFireTileActive(t, turnNumber);
                    lights.push({
                        px: FRAME_PX + x * TILE_PX + 8,
                        py: FRAME_PX + y * TILE_PX + 8,
                        r: (active ? 25 : 14) + flicker * (active ? 0.6 : 0.3),
                    });
                } else if (t.type === TILE.EXIT) {
                    lights.push({
                        px: FRAME_PX + x * TILE_PX + 8,
                        py: FRAME_PX + y * TILE_PX + 8,
                        r: 28 + flicker * 0.7,
                    });
                }
            }
        }

        if (enemies) {
            for (const e of enemies.values()) {
                if (e.type === 'spellcaster' || e.type === 'archLich') {
                    lights.push({
                        px: FRAME_PX + e.x * TILE_PX + 8,
                        py: FRAME_PX + e.y * TILE_PX + 6,
                        r: e.type === 'archLich' ? 26 : 16,
                    });
                }
            }
        }

        if (projectiles) {
            for (const p of projectiles.getLightSources()) {
                lights.push({ px: p.px, py: p.py, r: p.radius });
            }
        }

        const nLights = lights.length;
        const pixels = this.pixels;

        for (let y = 0; y < LOGICAL_H; y++) {
            const bRow = (y & 3) * 4;
            const rowOff = y * LOGICAL_W;
            for (let x = 0; x < LOGICAL_W; x++) {
                let best = 0;
                for (let i = 0; i < nLights; i++) {
                    const l = lights[i];
                    const dx = x - l.px;
                    const dy = y - l.py;
                    const r = l.r;
                    if (dx > r || dx < -r || dy > r || dy < -r) continue;
                    const d = Math.sqrt(dx * dx + dy * dy);
                    const contrib = 1 - d / r;
                    if (contrib > best) best = contrib;
                }

                const dithered = best + BAYER4[bRow + (x & 3)];
                let band = 3;
                if (dithered >= 0.52) band = 0;
                else if (dithered >= 0.3) band = 1;
                else if (dithered >= 0.12) band = 2;

                pixels[rowOff + x] = BAND_PACKED[band];
            }
        }

        this.ctx.putImageData(this.imageData, 0, 0);
        targetCtx.drawImage(this.canvas, 0, 0);
    }
}
