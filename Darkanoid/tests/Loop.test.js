import { describe, it, expect, vi } from 'vitest';
import { Loop } from '../js/Loop.js';
import { FIXED_STEP_MS, MAX_FRAME_DELTA_MS } from '../js/Config.js';

describe('Loop', () => {
    it('runs ~60 fixed updates for 1 second across 30Hz, 60Hz, and 120Hz frame deltas', () => {
        for (const hz of [30, 60, 120]) {
            const update = vi.fn();
            const render = vi.fn();
            const loop = new Loop(update, render, FIXED_STEP_MS);

            const frameDelta = 1000 / hz;
            for (let i = 0; i < hz; i++) {
                loop.step(frameDelta);
            }

            // Allow 59 or 60 depending on floating-point remainder (< 1 tick)
            expect(update.mock.calls.length).toBeGreaterThanOrEqual(59);
            expect(update.mock.calls.length).toBeLessThanOrEqual(60);
            expect(render).toHaveBeenCalledTimes(hz);
        }
    });

    it('clamps huge frame deltas to prevent spiral of death', () => {
        const update = vi.fn();
        const render = vi.fn();
        const loop = new Loop(update, render, FIXED_STEP_MS);

        loop.step(5000); // e.g. backgrounded tab
        const expectedMaxTicks = Math.round(MAX_FRAME_DELTA_MS / FIXED_STEP_MS); // 250ms @ 60Hz = 15 ticks
        expect(update).toHaveBeenCalledTimes(expectedMaxTicks);
    });
});
