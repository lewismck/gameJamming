/** @vitest-environment jsdom */
import { describe, it, expect, beforeEach, beforeAll } from 'vitest';
import { installGameDom, installCanvasMock, createCanvasContextMock } from './helpers/setupDom.js';

beforeAll(() => {
    installGameDom();
    installCanvasMock();
});

describe('Step 6 — Graze & HECK BOMB System', () => {
    let grazeBomb, Player, Enemy, Bullet, events, BALANCE;

    beforeEach(async () => {
        grazeBomb = await import('../js/systems/grazeBomb.js');
        Player = (await import('../js/classes/Player.js')).Player;
        Enemy = (await import('../js/classes/Enemy.js')).Enemy;
        Bullet = (await import('../js/classes/Bullet.js')).Bullet;
        events = await import('../js/events.js');
        BALANCE = (await import('../js/balance.js')).BALANCE;

        grazeBomb.resetHeckState(1);
    });

    it('initializes heckState with 1 bomb charge, 0 meter, and 0 total grazes', () => {
        const state = grazeBomb.heckState;
        expect(state.bombs).toBe(1);
        expect(state.meter).toBe(0);
        expect(state.totalGrazes).toBe(0);
        expect(state.grazePulseTimer).toBe(0);
    });

    it('evaluates near-miss bullet as a graze and triggers strictly once per bullet', () => {
        const player = new Player(200, 400); // 30x30, center (215, 415)
        // Bullet positioned ~24px away from player center (outside hit radius ~16px, inside graze radius ~34px)
        const bullet = new Bullet(200 + 24, 400, 0, 1, false, '#F00', 10, 3, 'rect');

        expect(bullet.hasGrazed).toBeFalsy();

        // First pass: registers graze!
        const grazed = grazeBomb.evaluateGraze(player, bullet, 1);
        expect(grazed).toBe(true);
        expect(bullet.hasGrazed).toBe(true);
        expect(grazeBomb.heckState.totalGrazes).toBe(1);
        expect(grazeBomb.heckState.meter).toBeGreaterThan(0);
        expect(grazeBomb.heckState.grazePulseTimer).toBe(10);

        // Second pass: does NOT graze again (strictly once per bullet)
        const secondPass = grazeBomb.evaluateGraze(player, bullet, 1);
        expect(secondPass).toBe(false);
        expect(grazeBomb.heckState.totalGrazes).toBe(1);
    });

    it('does not graze bullets that are far away', () => {
        const player = new Player(200, 400);
        const farBullet = new Bullet(50, 50, 0, 1, false, '#F00', 10, 3, 'rect');

        const grazed = grazeBomb.evaluateGraze(player, farBullet, 1);
        expect(grazed).toBe(false);
        expect(farBullet.hasGrazed).toBeFalsy();
        expect(grazeBomb.heckState.totalGrazes).toBe(0);
    });

    it('charges the HECK meter and awards a new bomb at 100% (capped at maxCharges)', () => {
        const player = new Player(200, 400);
        let earnedEvents = 0;
        const unsub = events.on('bomb:earned', () => {
            earnedEvents++;
        });

        // Set meter close to 100%
        grazeBomb.heckState.meter = 99;
        grazeBomb.heckState.bombs = 1;

        const bullet = new Bullet(200 + 22, 400, 0, 1, false, '#F00', 10, 3, 'rect');
        grazeBomb.evaluateGraze(player, bullet, 1);

        // Meter crossed 100%: rolled over and awarded +1 bomb!
        expect(grazeBomb.heckState.bombs).toBe(2);
        expect(grazeBomb.heckState.meter).toBeLessThan(100);
        expect(earnedEvents).toBe(1);

        // Push bombs up to cap (3)
        grazeBomb.heckState.bombs = BALANCE.bomb.maxCharges; // 3
        grazeBomb.heckState.meter = 99;
        const b2 = new Bullet(200 + 22, 400, 0, 1, false, '#F00', 10, 3, 'rect');
        grazeBomb.evaluateGraze(player, b2, 1);

        expect(grazeBomb.heckState.bombs).toBe(BALANCE.bomb.maxCharges); // Still 3 (capped)

        unsub();
    });

    it('HECK BOMB clears all enemy bullets, deals heavy damage to all enemies, and grants invulnerability', () => {
        const player = new Player(200, 400);
        const enemy1 = new Enemy(100, 100, 'default');
        const enemy2 = new Enemy(300, 100, 'heavy');
        const hp1 = enemy1.health;
        const hp2 = enemy2.health;

        const bullets = [
            new Bullet(150, 200, 0, 1, false, '#F00', 10, 3),
            new Bullet(250, 300, 0, 1, false, '#F00', 10, 3),
            new Bullet(220, 380, 0, 1, false, '#F00', 10, 3),
        ];

        grazeBomb.heckState.bombs = 1;

        const res = grazeBomb.triggerHeckBomb({
            player,
            enemies: [enemy1, enemy2],
            enemyBullets: bullets,
            scoreMultiplier: 2,
        });

        expect(res.success).toBe(true);
        expect(res.clearedCount).toBe(3);
        expect(res.bonusScore).toBe(3 * BALANCE.bomb.bulletClearScore * 2);
        expect(grazeBomb.heckState.bombs).toBe(0);

        // Invulnerability granted (1.5s = 90 frames)
        expect(player.invincibilityTimer).toBe(BALANCE.bomb.iframes);

        // All bullets deactivated and array emptied
        expect(bullets.length).toBe(0);

        // Enemies took heavy damage (35)
        expect(enemy1.health).toBeLessThan(hp1);
        expect(enemy2.health).toBeLessThan(hp2);
    });

    it('HECK BOMB fails cleanly when charges are 0', () => {
        const player = new Player(200, 400);
        grazeBomb.heckState.bombs = 0;

        const res = grazeBomb.triggerHeckBomb({
            player,
            enemies: [],
            enemyBullets: [],
        });

        expect(res.success).toBe(false);
        expect(res.reason).toBe('no_bombs');
    });

    it('renders HECK HUD bar with progress and bomb chip icons', async () => {
        const hud = await import('../js/ui/hud.js');
        const heckEl = document.getElementById('heckStatus');

        grazeBomb.heckState.meter = 65;
        grazeBomb.heckState.bombs = 2;

        hud.renderHeckHud(heckEl, grazeBomb.heckState);

        expect(heckEl.innerHTML).toContain('HECK');
        const fill = heckEl.querySelector('.heck-bar-fill');
        expect(fill.style.width).toBe('65%');
        expect(heckEl.querySelectorAll('.heck-chip.filled').length).toBe(2);
        expect(heckEl.querySelectorAll('.heck-chip.empty').length).toBe(1);
    });

    it('renders center BOMB pushbutton on touch deck canvas', async () => {
        const input = await import('../js/input.js');
        const ctx = createCanvasContextMock();

        // Should render touch deck containing the BOMB button without errors
        expect(() => input.drawTouchControlsOnTheirCanvas()).not.toThrow();
    });
});
