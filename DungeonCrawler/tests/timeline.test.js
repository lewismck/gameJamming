import { describe, it, expect, vi } from 'vitest';
import { Timeline } from '../js/app/Timeline.js';

describe('Timeline', () => {
    it('plays events sequentially in order', async () => {
        const order = [];
        const tl = new Timeline({
            A: async (e, ctx) => {
                await ctx.wait(10);
                order.push(e.v);
            },
            B: (e) => {
                order.push(e.v);
            },
        });

        const ok = await tl.play([
            { type: 'A', v: 1 },
            { type: 'B', v: 2 },
        ]);
        expect(ok).toBe(true);
        expect(order).toEqual([1, 2]);
    });

    it('cancels mid-playback cleanly and resolves pending waits as false', async () => {
        vi.useFakeTimers();
        const order = [];
        const tl = new Timeline({
            STEP: async (e, ctx) => {
                const ok = await ctx.wait(100);
                if (ok) order.push(e.v);
            },
        });

        const promise = tl.play([
            { type: 'STEP', v: 'first' },
            { type: 'STEP', v: 'second' },
        ]);

        tl.cancel();
        const completed = await promise;
        vi.advanceTimersByTime(500);
        expect(completed).toBe(false);
        expect(order).toEqual([]);
        vi.useRealTimers();
    });
});
