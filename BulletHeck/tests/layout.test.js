/** @vitest-environment jsdom */
import { describe, it, expect, beforeAll } from 'vitest';
import { installGameDom, installCanvasMock } from './helpers/setupDom.js';
import { MIN_ASPECT_RATIO, MAX_ASPECT_RATIO, setPlayfieldScale, playfieldScale } from '../js/constants.js';

beforeAll(() => {
    installGameDom();
    installCanvasMock();
});

describe('Adaptive Playfield & HiDPI Layout (Step 1)', () => {
    it('computes tall portrait dimensions for iPhone SE (375x667) and iPhone 14 Pro (393x852)', async () => {
        const { computePlayfieldDimensions } = await import('../js/game.js');

        const se = computePlayfieldDimensions(375, 667, 44, true);
        expect(se.width).toBeLessThanOrEqual(375);
        expect(se.height).toBeGreaterThan(se.width); // Portrait!
        expect(se.width / se.height).toBeGreaterThanOrEqual(MIN_ASPECT_RATIO - 0.01);

        const pro = computePlayfieldDimensions(393, 852, 44, true);
        expect(pro.width).toBeLessThanOrEqual(393);
        expect(pro.height).toBeGreaterThan(pro.width);
        expect(pro.width / pro.height).toBeGreaterThanOrEqual(MIN_ASPECT_RATIO - 0.01);
    });

    it('clamps wide desktop viewports (1440x900) to MAX_ASPECT_RATIO (4:3)', async () => {
        const { computePlayfieldDimensions } = await import('../js/game.js');

        const desktop = computePlayfieldDimensions(1440, 900, 52, false);
        const ratio = desktop.width / desktop.height;
        expect(ratio).toBeLessThanOrEqual(MAX_ASPECT_RATIO + 0.01);
        expect(desktop.width).toBeLessThanOrEqual(900);
        expect(desktop.height).toBeLessThanOrEqual(1000);
    });

    it('scales playfieldScale.spawn and playfieldScale.speedY within clamped bounds', () => {
        // Reference 800x600 -> spawn=1, speedY=1
        const ref = setPlayfieldScale(800, 600);
        expect(ref.spawn).toBeCloseTo(1, 2);
        expect(ref.speedY).toBeCloseTo(1, 2);

        // Small phone playfield -> smaller spawn factor (>= 0.6)
        const small = setPlayfieldScale(360, 460);
        expect(small.spawn).toBeGreaterThanOrEqual(0.6);
        expect(small.spawn).toBeLessThan(1);
        expect(small.speedY).toBeGreaterThanOrEqual(0.8);

        // Tall playfield -> speedY > 1 (<= 1.5)
        const tall = setPlayfieldScale(450, 840);
        expect(tall.speedY).toBeGreaterThan(1);
        expect(tall.speedY).toBeLessThanOrEqual(1.5);
        expect(playfieldScale).toEqual(tall);
    });
});
