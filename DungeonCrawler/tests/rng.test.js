import { describe, it, expect } from 'vitest';
import { createRng, deriveSeed } from '../js/core/rng.js';

describe('rng', () => {
    it('produces identical sequences for the same seed', () => {
        const a = createRng(12345);
        const b = createRng(12345);
        const seqA = Array.from({ length: 20 }, () => a.next());
        const seqB = Array.from({ length: 20 }, () => b.next());
        expect(seqA).toEqual(seqB);
    });

    it('produces different sequences for different seeds or derived depths', () => {
        const a = createRng(deriveSeed(12345, 0));
        const b = createRng(deriveSeed(12345, 1));
        expect(a.next()).not.toBe(b.next());
    });

    it('int stays in [0, max)', () => {
        const r = createRng(99);
        for (let i = 0; i < 200; i++) {
            const v = r.int(7);
            expect(v).toBeGreaterThanOrEqual(0);
            expect(v).toBeLessThan(7);
            expect(Number.isInteger(v)).toBe(true);
        }
    });
});
