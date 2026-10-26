/** @vitest-environment jsdom */
import { describe, it, expect, beforeEach } from 'vitest';
import { installGameDom, installCanvasMock, createCanvasContextMock } from './helpers/setupDom.js';
import { clearSpriteCache, getSpriteCacheSize } from '../js/render/spriteCache.js';

describe('Player Ship & Player Bullets Art (Step 3)', () => {
    beforeEach(() => {
        installGameDom();
        installCanvasMock();
        clearSpriteCache();
    });

    it('renders player idle, banking, power-up, low-HP, i-frame, and exploding states while keeping 30x30 hitbox', async () => {
        const { Player } = await import('../js/classes/Player.js');
        const ctx = createCanvasContextMock();

        const p = new Player(100, 100);
        expect(p.width).toBe(30);
        expect(p.height).toBe(30);

        // Idle draw populates sprite cache
        p.draw(ctx);
        expect(getSpriteCacheSize()).toBeGreaterThan(0);

        // Banking + Curtain + Omni + Shield + Beam states
        p.vx = 4.5;
        p.hasCurtainPowerUp = true;
        p.hasOmniFire = true;
        p.hasShield = true;
        p.hasBeamPowerUp = true;
        p.beamActive = true;
        p.beamAngle = -Math.PI / 3;
        p.muzzleFlashTimer = 2;
        expect(() => p.draw(ctx)).not.toThrow();

        // Low HP + Invincibility white flash
        p.health = 1;
        p.invincibilityTimer = 8;
        expect(() => p.draw(ctx)).not.toThrow();

        // Exploding debris & shockwave state
        p.isExploding = true;
        p.explosionTimer = 30;
        expect(() => p.draw(ctx)).not.toThrow();
    });

    it('renders elongated neon player bullets rotated along velocity without throwing', async () => {
        const { Bullet } = await import('../js/classes/Bullet.js');
        const ctx = createCanvasContextMock();

        const b = new Bullet(120, 120, 0.707, -0.707, true, '#FF218C', 6, 8, 'rect');
        expect(() => b.draw(ctx)).not.toThrow();
        expect(getSpriteCacheSize()).toBeGreaterThan(0);
    });
});
