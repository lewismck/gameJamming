/** @vitest-environment jsdom */
import { describe, it, expect, beforeEach } from 'vitest';
import { installGameDom, installCanvasMock, createCanvasContextMock } from './helpers/setupDom.js';
import { clearSpriteCache } from '../js/render/spriteCache.js';
import {
    BackgroundManager,
    SECTOR_NAMES,
    WARP_TRANSITION_FRAMES,
} from '../js/render/background/BackgroundManager.js';
import {
    createNeonNebulaTheme,
    createSynthGridTheme,
    createAsteroidAlleyTheme,
    createCircuitCityTheme,
    createCandyCosmosTheme,
    createHyperspaceTheme,
} from '../js/render/background/themes.js';

describe('Background Sectors (Step 2)', () => {
    beforeEach(() => {
        installGameDom();
        installCanvasMock();
        clearSpriteCache();
    });

    it('implements the required interface across all 6 sector themes and draws without error', () => {
        const themes = [
            createNeonNebulaTheme(100),
            createSynthGridTheme(100),
            createAsteroidAlleyTheme(100),
            createCircuitCityTheme(100),
            createCandyCosmosTheme(100),
            createHyperspaceTheme(100),
        ];

        const ctx = createCanvasContextMock();
        themes.forEach((theme, idx) => {
            expect(theme.name).toBe(SECTOR_NAMES[idx]);
            expect(typeof theme.update).toBe('function');
            expect(typeof theme.draw).toBe('function');
            expect(typeof theme.resize).toBe('function');

            expect(() => {
                theme.update(1);
                theme.draw(ctx, 400, 600);
                theme.resize(400, 600);
            }).not.toThrow();
        });
    });

    it('cycles sectors via setSector and nextSector with a 90-frame warp transition', () => {
        const bm = new BackgroundManager(1337);
        const ctx = createCanvasContextMock();
        expect(bm.sector).toBe(0);
        expect(bm.currentSectorName).toBe('NEON NEBULA');

        bm.setSector(2, false);
        expect(bm.sector).toBe(2);
        expect(bm.currentSectorName).toBe('ASTEROID ALLEY');

        bm.nextSector(true);
        expect(bm.transition).not.toBeNull();
        expect(bm.transition.targetSector).toBe(3);

        // Before halfway point, old sector is still active
        bm.update(WARP_TRANSITION_FRAMES * 0.25);
        expect(bm.sector).toBe(2);
        bm.draw(ctx, 400, 600);

        // Past halfway point, theme swaps to target sector 3 (Circuit City)
        bm.update(WARP_TRANSITION_FRAMES * 0.35);
        expect(bm.sector).toBe(3);
        expect(bm.currentSectorName).toBe('CIRCUIT CITY');

        // At end of transition, transition clears
        bm.update(WARP_TRANSITION_FRAMES * 0.5);
        expect(bm.transition).toBeNull();

        // Sector 5 wraps back to Neon Nebula on cycle 1
        bm.setSector(5, false);
        expect(bm.currentSectorName).toBe('HYPERSPACE WARP');
        bm.setSector(6, false);
        expect(bm.currentSectorName).toBe('SYNTH GRID');
        expect(bm.cycle).toBe(1);
        expect(() => bm.draw(ctx, 400, 600)).not.toThrow();
    });

    it('produces deterministic star/rock layouts for identical seeds', () => {
        const nebA = createNeonNebulaTheme(4242);
        const nebB = createNeonNebulaTheme(4242);
        const nebC = createNeonNebulaTheme(9999);

        expect(nebA.stars).toEqual(nebB.stars);
        expect(nebA.stars).not.toEqual(nebC.stars);

        const astA = createAsteroidAlleyTheme(4242);
        const astB = createAsteroidAlleyTheme(4242);
        expect(astA.rocks.map(r => r.u)).toEqual(astB.rocks.map(r => r.u));
    });
});
