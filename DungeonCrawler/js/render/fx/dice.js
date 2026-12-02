import { PALETTE } from '../../config/palette.js';
import { TIMINGS } from '../../config/timings.js';
import { LOGICAL_W, LOGICAL_H } from '../layout.js';
import { getSpriteFrame } from '../spriteCache.js';
import { D20_SPRITE } from '../art/sprites/fx.js';
import { drawPixelText } from '../pixelFont.js';

/**
 * On-canvas d20 spin & result banner (bug B10).
 */
export class DiceOverlay {
    constructor() {
        this.active = null; // { roll, damage, phase: 'spin' | 'result' }
    }

    async playRoll(roll, damage, ctx, { crit = false } = {}) {
        this.active = { roll, damage, crit, phase: 'spin' };
        const okSpin = await ctx.wait(TIMINGS.diceSpinMs);
        if (!okSpin) {
            this.active = null;
            return;
        }
        this.active.phase = 'result';
        await ctx.wait(TIMINGS.diceHoldMs);
        this.active = null;
    }

    updateAndDraw(ctx, now = performance.now()) {
        if (!this.active) return;

        const cx = Math.floor(LOGICAL_W / 2);
        const cy = Math.floor(LOGICAL_H / 2);
        const boxW = 68;
        const boxH = 44;
        const bx = cx - Math.floor(boxW / 2);
        const by = cy - Math.floor(boxH / 2);

        // Backdrop panel
        ctx.fillStyle = 'rgba(20, 12, 28, 0.9)';
        ctx.fillRect(bx, by, boxW, boxH);
        ctx.fillStyle = PALETTE.gold;
        ctx.fillRect(bx, by, boxW, 1);
        ctx.fillRect(bx, by + boxH - 1, boxW, 1);
        ctx.fillRect(bx, by, 1, boxH);
        ctx.fillRect(bx + boxW - 1, by, 1, boxH);

        const frame =
            this.active.phase === 'spin'
                ? Math.floor((now / 1000) * D20_SPRITE.fps)
                : 0;
        const die = getSpriteFrame('d20', D20_SPRITE, frame);
        ctx.drawImage(die.canvas, cx - 8, by + 5);

        if (this.active.phase === 'result') {
            drawPixelText(ctx, String(this.active.roll), cx, by + 13, {
                color: PALETTE.ink,
                shadow: null,
            });
            const label = this.active.crit
                ? 'CRIT +AP'
                : this.active.damage === 0
                    ? 'MISS'
                    : `${this.active.damage} DMG`;
            const col = this.active.crit || this.active.damage === 4
                ? PALETTE.gold
                : this.active.damage === 0
                    ? PALETTE.steel
                    : PALETTE.ember;
            drawPixelText(ctx, label, cx, by + 31, { color: col, shadow: PALETTE.ink });
        } else {
            drawPixelText(ctx, 'ROLL...', cx, by + 31, { color: PALETTE.bone });
        }
    }
}
