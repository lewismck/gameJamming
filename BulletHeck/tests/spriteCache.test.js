/** @vitest-environment jsdom */
import { describe, it, expect, beforeEach } from 'vitest';
import { installGameDom, installCanvasMock } from './helpers/setupDom.js';
import { getSprite, drawSprite, clearSpriteCache, getSpriteCacheSize } from '../js/render/spriteCache.js';

describe('Sprite Cache', () => {
    beforeEach(() => {
        installGameDom();
        installCanvasMock();
        clearSpriteCache();
    });

    it('caches sprites by key and DPR and only runs drawFn once per key/DPR', () => {
        let drawCount = 0;
        const s1 = getSprite('ship', 32, 32, () => { drawCount++; }, 1);
        const s2 = getSprite('ship', 32, 32, () => { drawCount++; }, 1);
        expect(s1).toBe(s2);
        expect(drawCount).toBe(1);

        const sHiDpi = getSprite('ship', 32, 32, () => { drawCount++; }, 2);
        expect(sHiDpi).not.toBe(s1);
        expect(drawCount).toBe(2);
        expect(getSpriteCacheSize()).toBe(2);
    });

    it('clears cache on clearSpriteCache() and safely draws sprites', () => {
        const s = getSprite('orb', 16, 16, () => {}, 1);
        const ctx = document.getElementById('gameCanvas').getContext('2d');
        expect(() => drawSprite(ctx, s, 50, 50, 0.5, 1.2, 1.2)).not.toThrow();

        clearSpriteCache();
        expect(getSpriteCacheSize()).toBe(0);
    });
});
