// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { setupTestEnv } from './helpers/setupDom.js';

describe('Performance & Polish Pass — Quality Tiers & Particle Pooling (Step 8)', () => {
    let quality;
    let spriteCache;
    let particleMod;
    let game;

    beforeEach(async () => {
        setupTestEnv();
        quality = await import('../js/render/quality.js');
        spriteCache = await import('../js/render/spriteCache.js');
        particleMod = await import('../js/classes/Particle.js');
        game = await import('../js/game.js');
        quality.initQualityManager('');
        particleMod.clearParticlePool();
        game.particles.length = 0;
    });

    it('parses ?quality=low|med|high query parameter and caps DPR accordingly', () => {
        window.devicePixelRatio = 3;

        quality.initQualityManager('?quality=high');
        expect(quality.getQualityTier()).toBe('high');
        expect(spriteCache.renderScale()).toBe(2);

        quality.initQualityManager('?quality=med');
        expect(quality.getQualityTier()).toBe('med');
        expect(spriteCache.renderScale()).toBe(1.5);

        quality.initQualityManager('?quality=low');
        expect(quality.getQualityTier()).toBe('low');
        expect(spriteCache.renderScale()).toBe(1);
        expect(document.getElementById('gameContainer').classList.contains('quality-low')).toBe(true);
    });

    it('steps down quality automatically when average frame time stays above 18ms for 120 frames', () => {
        quality.initQualityManager('');
        expect(quality.getQualityTier()).toBe('high');

        // 120 slow frames (22ms) -> steps down from high to med
        for (let i = 0; i < 120; i++) {
            quality.recordFrameForQuality(22);
        }
        expect(quality.getQualityTier()).toBe('med');

        // Another 120 slow frames (24ms) -> steps down from med to low
        for (let i = 0; i < 120; i++) {
            quality.recordFrameForQuality(24);
        }
        expect(quality.getQualityTier()).toBe('low');
        expect(document.getElementById('gameContainer').classList.contains('quality-low')).toBe(true);
    });

    it('reuses Particle instances via object pool and caps active particles by quality tier', () => {
        const p1 = particleMod.acquireParticle(10, 20, 1, -1, '#FF2E97', 4, 30);
        expect(p1.active).toBe(true);
        expect(p1.x).toBe(10);

        particleMod.releaseParticle(p1);
        expect(p1.active).toBe(false);
        expect(particleMod.getParticlePoolSize()).toBe(1);

        const p2 = particleMod.acquireParticle(50, 60, 2, 2, '#22F0FF', 3, 15);
        expect(p2).toBe(p1); // Reused exact same object instance!
        expect(p2.x).toBe(50);
        expect(p2.active).toBe(true);
        expect(particleMod.getParticlePoolSize()).toBe(0);

        // Verify maxParticles cap on low tier
        quality.setQualityTier('low', true);
        for (let i = 0; i < 140; i++) {
            game.spawnPooledParticle(i, i, 0, 0, '#FFF', 2, 20);
        }
        expect(game.particles.length).toBeLessThanOrEqual(quality.QUALITY_TIERS.low.maxParticles);
    });
});
