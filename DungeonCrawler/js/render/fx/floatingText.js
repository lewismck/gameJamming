import { PALETTE } from '../../config/palette.js';
import { TIMINGS } from '../../config/timings.js';
import { FRAME_PX, TILE_PX, LOGICAL_W } from '../layout.js';
import { drawPixelText, measurePixelText } from '../pixelFont.js';

export class FloatingTextSystem {
    constructor() {
        this.entries = [];
    }

    spawnTile(tx, ty, text, color = PALETTE.bone, now = performance.now()) {
        const str = String(text);
        const { w } = measurePixelText(str, 1);
        const rawX = FRAME_PX + tx * TILE_PX + TILE_PX / 2;
        const clampedX = Math.max(w / 2 + 2, Math.min(LOGICAL_W - w / 2 - 2, rawX));
        const startY = Math.max(6, FRAME_PX + ty * TILE_PX - 2);

        this.entries.push({
            x: clampedX,
            y: startY,
            text: str,
            color,
            born: now,
            life: TIMINGS.floatTextMs,
        });
    }

    updateAndDraw(ctx, now = performance.now()) {
        const next = [];
        for (const e of this.entries) {
            const age = now - e.born;
            if (age >= e.life) continue;
            const p = age / e.life;
            const y = Math.round(e.y - p * 12);
            ctx.save();
            if (p > 0.7) ctx.globalAlpha = Math.max(0, (1 - p) / 0.3);
            drawPixelText(ctx, e.text, e.x, y, { color: e.color, shadow: PALETTE.ink });
            ctx.restore();
            next.push(e);
        }
        this.entries = next;
    }
}
