/** @vitest-environment jsdom */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { setupTestEnv } from './helpers/setupDom.js';
import { BALANCE, resetBalance } from '../js/balance.js';

describe('Step 1 — Pickup Magnet & Forgiving Collection', () => {
    let game;
    let PowerUp;
    let Player;

    beforeEach(async () => {
        setupTestEnv();
        resetBalance();
        game = await import('../js/game.js');
        ({ PowerUp } = await import('../js/classes/PowerUp.js'));
        ({ Player } = await import('../js/classes/Player.js'));
    });

    afterEach(() => {
        resetBalance();
    });

    it('pulls a pickup within magnetRadius into the player within 35 frames', () => {
        game.initGame({ headless: true });
        const player = new Player(200, 300); // center at (215, 315)
        // Spawn pickup 60px to the right of player center (within default 80px magnetRadius)
        const pickup = new PowerUp(275, 315, 'shield');

        let collectedAtFrame = -1;
        for (let f = 1; f <= 35; f++) {
            pickup.update(player);
            if (pickup.isCollectedBy(player)) {
                collectedAtFrame = f;
                break;
            }
        }

        expect(pickup.magnetized).toBe(true);
        expect(collectedAtFrame).toBeGreaterThan(0);
        expect(collectedAtFrame).toBeLessThanOrEqual(35);
    });

    it('does not magnetize pickups outside magnetRadius, drifting downward at fallSpeed', () => {
        game.initGame({ headless: true });
        const player = new Player(100, 500);
        const pickup = new PowerUp(400, 100, 'curtainShot'); // >300px away
        const startY = pickup.y;

        pickup.update(player);
        expect(pickup.magnetized).toBe(false);
        expect(pickup.y).toBeGreaterThan(startY);
    });

    it('collectPadding forgives near-miss brushes just outside the raw 20x20 hitbox', () => {
        const player = new Player(200, 200); // [200..230, 200..230]
        const pickup = new PowerUp(240, 215, 'healthBoost'); // x in [230..250], touching edge + 4px gap if shifted
        pickup.x = 234; // 4px gap outside player's right edge (230), within collectPadding (6px)

        expect(player.isCollidingWith(pickup)).toBe(false);
        expect(pickup.isCollectedBy(player)).toBe(true);

        pickup.x = 240; // 10px gap > collectPadding (6px)
        expect(pickup.isCollectedBy(player)).toBe(false);
    });
});
