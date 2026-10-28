/** @vitest-environment jsdom */
import { describe, it, expect, beforeEach } from 'vitest';
import { setupTestEnv, createCanvasContextMock } from './helpers/setupDom.js';
import { BALANCE } from '../js/balance.js';

describe('Step 4 — Enemy Behaviours & Formations', () => {
    let game;
    let Enemy;
    let pacing;

    beforeEach(async () => {
        setupTestEnv();
        game = await import('../js/game.js');
        ({ Enemy } = await import('../js/classes/Enemy.js'));
        pacing = await import('../js/systems/pacingDirector.js');
        game.initGame({ headless: true });
    });

    it('Squiddo Diver approaches hover height, flashes telegraph, and executes a high-speed dash', () => {
        const diver = new Enemy(200, 0, 'default', 'triangle', 'diver');
        expect(diver.behavior).toBe('diver');
        expect(diver.diveState).toBe('approach');

        // Update until diver reaches hover height
        while (diver.diveState === 'approach' && diver.y < 300) {
            diver.update();
        }

        expect(diver.diveState).toBe('telegraph');
        expect(diver.diveTimer).toBe(BALANCE.enemies.diverTelegraphFrames);
        expect(Math.hypot(diver.diveVx, diver.diveVy)).toBeCloseTo(BALANCE.enemies.diverDashSpeed, 1);

        // Advance through telegraph
        const initialBullets = game.enemyBullets.length;
        while (diver.diveState === 'telegraph') {
            diver.update();
        }

        expect(diver.diveState).toBe('dash');
        // Upon entering dash, fires a pair of flank sparks
        expect(game.enemyBullets.length).toBe(initialBullets + 2);

        // In dash state, diver moves by diveVx, diveVy
        const prevX = diver.x;
        const prevY = diver.y;
        diver.update();
        expect(diver.x - prevX).toBeCloseTo(diver.diveVx, 1);
        expect(diver.y - prevY).toBeCloseTo(diver.diveVy, 1);
    });

    it('Saucy Sniper parks near top, displays 0.6s laser aim line before firing, and never fires without aim line', () => {
        const sniper = new Enemy(200, 0, 'default', 'oblongRectangle', 'sniper');
        expect(sniper.behavior).toBe('sniper');

        // Moves down to sniperParkY
        while (sniper.y < sniper.sniperParkY) {
            sniper.update();
        }
        expect(sniper.y).toBeGreaterThanOrEqual(sniper.sniperParkY);

        // When shootTimer expires, sniper enters aim state
        sniper.shootTimer = 1;
        sniper.update();
        expect(sniper.sniperAimTimer).toBe(BALANCE.enemies.sniperAimFrames);

        // While aiming, sniper draws aim line without throwing
        const ctx = createCanvasContextMock();
        expect(() => sniper.draw(ctx)).not.toThrow();

        const bulletsBefore = game.enemyBullets.length;
        // Count down aim timer until 1 frame before firing
        while (sniper.sniperAimTimer > 1) {
            sniper.update();
            expect(game.enemyBullets.length).toBe(bulletsBefore); // Has not fired yet
        }

        // Final frame fires the high-speed sniper bullet
        sniper.update();
        expect(game.enemyBullets.length).toBe(bulletsBefore + 1);
        const bullet = game.enemyBullets[game.enemyBullets.length - 1];
        expect(bullet.speed).toBe(BALANCE.enemies.sniperBulletSpeed);
        expect(bullet.color).toBe('#FF3B3B');
    });

    it('Wormo Mine-Layer drops slow-drifting mines', () => {
        const minelayer = new Enemy(200, 50, 'default', 'oblongRectangle', 'minelayer');
        expect(minelayer.behavior).toBe('minelayer');

        game.enemyBullets.length = 0;
        minelayer.shootTimer = 1;
        minelayer.update();

        expect(game.enemyBullets.length).toBe(1);
        const mine = game.enemyBullets[0];
        expect(mine.shape).toBe('circle');
        expect(mine.speed).toBe(BALANCE.enemies.mineSpeedY);
        expect(mine.width).toBe(16);
    });

    it('Cubert Swarm has scaled-down size, 1 HP, and executes sine wave motion', () => {
        const swarm = new Enemy(200, 50, 'default', 'square', 'swarm');
        expect(swarm.behavior).toBe('swarm');
        expect(swarm.health).toBe(1);
        expect(swarm.maxHealth).toBe(1);
        expect(swarm.movementPattern).toBe('sine');
        expect(swarm.width).toBeLessThan(35); // Scaled down by swarmSizeScale
    });

    it('spawns formations correctly (v_formation, line_sweep, pincer, swarm_snake, ring_drop)', () => {
        // V-formation
        game.enemies.length = 0;
        game.spawnEnemyFromSpec({
            formation: 'v_formation',
            count: 3,
            type: 'default',
            shape: 'triangle',
            behavior: 'diver',
        });
        expect(game.enemies.length).toBe(3);
        expect(game.enemies.every(e => e.behavior === 'diver')).toBe(true);
        // Middle enemy should be further down than the wings
        const [left, center, right] = game.enemies;
        expect(center.y).toBeGreaterThan(left.y);
        expect(center.y).toBeGreaterThan(right.y);

        // Line sweep
        game.enemies.length = 0;
        game.spawnEnemyFromSpec({
            formation: 'line_sweep',
            count: 4,
            type: 'default',
            shape: 'triangle',
            behavior: 'diver',
        });
        expect(game.enemies.length).toBe(4);
        expect(game.enemies[0].x).toBeLessThan(game.enemies[1].x);
        expect(game.enemies[1].x).toBeLessThan(game.enemies[2].x);
        expect(game.enemies[2].x).toBeLessThan(game.enemies[3].x);

        // Pincer
        game.enemies.length = 0;
        game.spawnEnemyFromSpec({
            formation: 'pincer',
            count: 2,
            type: 'default',
            shape: 'oblongRectangle',
            behavior: 'minelayer',
        });
        expect(game.enemies.length).toBe(2);
        const [pincerLeft, pincerRight] = game.enemies;
        expect(pincerLeft.speedX).toBeGreaterThan(0); // Entering from left
        expect(pincerRight.speedX).toBeLessThan(0);   // Entering from right

        // Swarm snake
        game.enemies.length = 0;
        game.spawnEnemyFromSpec({
            formation: 'swarm_snake',
            count: 6,
            type: 'default',
            shape: 'square',
            behavior: 'swarm',
        });
        expect(game.enemies.length).toBe(6);
        expect(game.enemies.every(e => e.behavior === 'swarm')).toBe(true);
        // Staggered Y coordinates in a line
        for (let i = 1; i < game.enemies.length; i++) {
            expect(game.enemies[i].y).toBeLessThan(game.enemies[i - 1].y);
        }

        // Ring drop
        game.enemies.length = 0;
        game.spawnEnemyFromSpec({
            formation: 'ring_drop',
            count: 5,
            type: 'default',
            shape: 'oblongRectangle',
            behavior: 'sniper',
        });
        expect(game.enemies.length).toBe(5);
        expect(game.enemies.every(e => e.behavior === 'sniper')).toBe(true);
    });

    it('pickThreatSpawn selects formations when budget and intensity thresholds are met', () => {
        // At intensity 0.55 and budget 5.0, formations can be chosen
        let formationCount = 0;
        for (let i = 0; i < 50; i++) {
            const spec = pacing.pickThreatSpawn({
                budget: 5.0,
                intensity: 0.55,
                rng: () => 0.1, // Forces formation check branch (< 0.35)
            });
            if (spec && spec.formation) {
                formationCount++;
            }
        }
        expect(formationCount).toBe(50);
    });
});
