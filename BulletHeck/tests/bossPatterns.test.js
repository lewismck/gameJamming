/** @vitest-environment jsdom */
import { describe, it, expect, beforeEach, beforeAll } from 'vitest';
import { installGameDom, installCanvasMock } from './helpers/setupDom.js';

beforeAll(() => {
    installGameDom();
    installCanvasMock();
});

describe('Boss Pattern Library & 3 HP Phases', () => {
    let Enemy, Bullet, bossPatterns, statsManager, BALANCE, events;

    beforeEach(async () => {
        Enemy = (await import('../js/classes/Enemy.js')).Enemy;
        Bullet = (await import('../js/classes/Bullet.js')).Bullet;
        bossPatterns = await import('../js/systems/bossPatterns.js');
        statsManager = (await import('../js/stats.js')).statsManager;
        BALANCE = (await import('../js/balance.js')).BALANCE;
        events = await import('../js/events.js');

        // Reset stats
        statsManager.currentStats.bossesKilled = 0;
    });

    it('maps boss indices to all 6 named bosses and initializes Phase 1', () => {
        const expected = [
            'RIDLEE',
            'WAYLAND-UTANI',
            'HYDROGEN SONATA',
            'GUNBOAT DIPLOMAT',
            'VOIGHT-KAMPFF',
            'WINTERMUTE-X',
        ];

        expected.forEach((name, idx) => {
            expect(bossPatterns.getBossNameForIndex(idx)).toBe(name);
            statsManager.currentStats.bossesKilled = idx;
            const boss = new Enemy(160, 50, 'boss');
            expect(boss.bossName).toBe(name);
            expect(boss.bossPhase).toBe(1);
            expect(boss.phaseTransitionTimer).toBe(0);
            expect(boss.loop).toBe(Math.floor(idx / 6));
        });
    });

    it('transitions to Phase 2 at <= 66% HP and Phase 3 at <= 33% HP with events and invulnerability', () => {
        const phaseEvents = [];
        const unsub = events.on('boss:phase', (payload) => {
            phaseEvents.push(payload);
        });

        statsManager.currentStats.bossesKilled = 0; // RIDLEE
        const boss = new Enemy(160, 50, 'boss');
        const maxHp = boss.maxHealth;

        // Deal damage down to 70% HP -> still phase 1
        boss.takeDamage(maxHp * 0.30);
        expect(boss.bossPhase).toBe(1);
        expect(phaseEvents.length).toBe(0);

        // Deal damage across 66% threshold (to 60% HP) -> triggers Phase 2
        boss.takeDamage(maxHp * 0.10);
        expect(boss.bossPhase).toBe(2);
        expect(phaseEvents.length).toBe(1);
        expect(phaseEvents[0].phase).toBe(2);
        expect(phaseEvents[0].name).toBe('RIDLEE');
        expect(boss.phaseTransitionTimer).toBe(BALANCE.boss.phaseTransitionFrames);

        // While in phase transition, damage is ignored (invulnerability window)
        const hpBefore = boss.health;
        boss.takeDamage(10);
        expect(boss.health).toBe(hpBefore);

        // Advance transition timer
        boss.phaseTransitionTimer = 0;

        // Deal damage down to 30% HP -> triggers Phase 3 Rage
        boss.takeDamage(maxHp * 0.35);
        expect(boss.bossPhase).toBe(3);
        expect(phaseEvents.length).toBe(2);
        expect(phaseEvents[1].phase).toBe(3);
        expect(boss.phaseTransitionTimer).toBe(BALANCE.boss.phaseTransitionFrames);

        unsub();
    });

    it('Bullet supports delay, accel, curve, and retargetAt kinematic options', () => {
        // 1. Delay
        const delayedBullet = new Bullet(100, 100, 1, 0, false, '#FFF', 10, 5, 'rect', { delay: 3 });
        delayedBullet.update(); // frame 1: delay 2
        expect(delayedBullet.x).toBe(100);
        delayedBullet.update(); // frame 2: delay 1
        expect(delayedBullet.x).toBe(100);
        delayedBullet.update(); // frame 3: delay 0
        expect(delayedBullet.x).toBe(100);
        delayedBullet.update(); // frame 4: moves!
        expect(delayedBullet.x).toBe(105);

        // 2. Accel
        const accelBullet = new Bullet(100, 100, 1, 0, false, '#FFF', 10, 2, 'rect', { accel: 0.5, maxSpeed: 4 });
        accelBullet.update();
        expect(accelBullet.speed).toBe(2.5);
        expect(accelBullet.x).toBe(102.5);

        // 3. Curve
        const curveBullet = new Bullet(100, 100, 1, 0, false, '#FFF', 10, 2, 'rect', { curve: 0.1 });
        curveBullet.update();
        expect(curveBullet.dy).not.toBe(0);

        // 4. Retarget
        const target = { x: 200, y: 100, width: 20, height: 20 };
        const retargetBullet = new Bullet(100, 100, 0, 1, false, '#FFF', 10, 3, 'rect', {
            retargetAt: 2,
            retargetTarget: target,
            retargetSpeed: 6
        });
        retargetBullet.update(); // frame 1
        expect(retargetBullet.dx).toBe(0);
        retargetBullet.update(); // frame 2: retargets towards target (which is to the right, dx > 0.9)
        expect(retargetBullet.dx).toBeGreaterThan(0.9);
        expect(retargetBullet.speed).toBe(6);
    });

    it('Gunboat Diplomat wall pattern always guarantees a dodgeable safe gap of at least safeGapWidth', async () => {
        const { enemyBullets } = await import('../js/game.js');
        statsManager.currentStats.bossesKilled = 3; // GUNBOAT DIPLOMAT
        const boss = new Enemy(160, 50, 'boss');

        // Clear existing bullets
        enemyBullets.length = 0;

        // Execute Gunboat phase 1 pattern
        bossPatterns.executeBossPattern(boss, { active: true, x: 200, y: 500, width: 24, height: 24 }, 400, 600);
        expect(enemyBullets.length).toBeGreaterThan(0);

        // Sort bullet X coordinates
        const xs = enemyBullets.map(b => b.x + b.width / 2).sort((a, b) => a - b);

        // Check the maximum gap between adjacent bullets in the wall
        let maxGap = 0;
        for (let i = 1; i < xs.length; i++) {
            const gap = xs[i] - xs[i - 1];
            if (gap > maxGap) maxGap = gap;
        }

        // Must leave at least safeGapWidth (64px) for player (width 24) to weave through
        expect(maxGap).toBeGreaterThanOrEqual(BALANCE.boss.safeGapWidth);
    });

    it('Wayland-Utani acid rain columns guarantee safe open lanes', async () => {
        const { enemyBullets } = await import('../js/game.js');
        statsManager.currentStats.bossesKilled = 1; // WAYLAND-UTANI
        const boss = new Enemy(160, 50, 'boss');

        enemyBullets.length = 0;
        bossPatterns.executeBossPattern(boss, { active: true, x: 200, y: 500, width: 24, height: 24 }, 400, 600);

        // Wayland divides into 6 lanes and leaves at least 2 safe
        expect(enemyBullets.length).toBeLessThanOrEqual(4);
        expect(enemyBullets.length).toBeGreaterThan(0);
    });

    it('Hydrogen Sonata flower spirals produce curving radial petals', async () => {
        const { enemyBullets } = await import('../js/game.js');
        statsManager.currentStats.bossesKilled = 2; // HYDROGEN SONATA
        const boss = new Enemy(160, 50, 'boss');

        enemyBullets.length = 0;
        bossPatterns.executeBossPattern(boss, { active: true, x: 200, y: 500, width: 24, height: 24 }, 400, 600);

        expect(enemyBullets.length).toBe(4);
        expect(enemyBullets[0].curve).toBe(0.007);
    });

    it('respects pacingState soft bullet cap', async () => {
        const { enemyBullets } = await import('../js/game.js');
        const { pacingState } = await import('../js/systems/pacingDirector.js');

        statsManager.currentStats.bossesKilled = 0;
        const boss = new Enemy(160, 50, 'boss');

        // Fill bullets up to the cap
        pacingState.bulletCap = 50;
        enemyBullets.length = 0;
        for (let i = 0; i < 50; i++) {
            enemyBullets.push(new Bullet(0, 0, 0, 1));
        }

        // Try executing attack
        bossPatterns.executeBossPattern(boss, { active: true, x: 200, y: 500, width: 24, height: 24 }, 400, 600);

        // No new bullets should have been spawned because cap is reached
        expect(enemyBullets.length).toBe(50);
    });
});
