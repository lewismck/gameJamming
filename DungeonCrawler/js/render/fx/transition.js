import { PALETTE } from '../../config/palette.js';
import { LOGICAL_W, LOGICAL_H } from '../layout.js';

const BAYER4 = [
    0, 8, 2, 10,
    12, 4, 14, 6,
    3, 11, 1, 9,
    15, 7, 13, 5,
];

/**
 * Bayer-dithered dissolve transition (level clear / restart).
 */
export class TransitionEffect {
    constructor() {
        this.mode = null; // 'out' | 'in' | null
        this.start = 0;
        this.duration = 0;
    }

    fadeOut(durationMs, now = performance.now()) {
        this.mode = 'out';
        this.start = now;
        this.duration = Math.max(1, durationMs);
    }

    fadeIn(durationMs, now = performance.now()) {
        this.mode = 'in';
        this.start = now;
        this.duration = Math.max(1, durationMs);
    }

    updateAndDraw(ctx, now = performance.now()) {
        if (!this.mode) return;
        const raw = Math.min(1, (now - this.start) / this.duration);
        const coverage = this.mode === 'out' ? raw : 1 - raw;

        if (this.mode === 'in' && raw >= 1) {
            this.mode = null;
            return;
        }
        if (coverage <= 0) return;

        const threshold = Math.ceil(coverage * 16);
        ctx.fillStyle = PALETTE.ink;
        for (let y = 0; y < LOGICAL_H; y += 2) {
            const by = ((y >> 1) & 3) * 4;
            for (let x = 0; x < LOGICAL_W; x += 2) {
                if (BAYER4[by + ((x >> 1) & 3)] < threshold) {
                    ctx.fillRect(x, y, 2, 2);
                }
            }
        }
    }
}
