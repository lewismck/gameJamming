/** @vitest-environment jsdom */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { setupTestEnv } from './helpers/setupDom.js';
import { BALANCE, resetBalance } from '../js/balance.js';
import {
    pacingState,
    resetPacingDirector,
    computeSectorBaseIntensity,
    computeWaveOscillation,
    computeAdaptiveOffset,
    computeIntensity,
    computeEnemyBulletCap,
    canEnemyFire,
    stepPacingDirector,
    notifyBossDefeated,
} from '../js/systems/pacingDirector.js';
import { runSimulation } from './helpers/simulate.js';

describe('Step 3 — Pacing Director (Sectors, Waves, Threat Budget & Bullet Cap)', () => {
    let game;
    let Enemy;

    beforeEach(async () => {
        setupTestEnv();
        resetBalance();
        resetPacingDirector(1);
        game = await import('../js/game.js');
        ({ Enemy } = await import('../js/classes/Enemy.js'));
    });

    afterEach(() => {
        resetBalance();
        resetPacingDirector(1);
    });

    it('computeSectorBaseIntensity rises monotonically across sectors and soft-caps with sqrt after sector 6', () => {
        const bases = [1, 2, 3, 4, 5, 6, 7, 8, 10].map(s => computeSectorBaseIntensity(s));
        for (let i = 1; i < bases.length; i++) {
            expect(bases[i]).toBeGreaterThan(bases[i - 1]);
        }
        // Step between sector 1->2 is linear (0.13); step between sector 7->8 is smaller due to sqrt soft-cap
        const earlyStep = computeSectorBaseIntensity(2) - computeSectorBaseIntensity(1);
        const lateStep = computeSectorBaseIntensity(8) - computeSectorBaseIntensity(7);
        expect(earlyStep).toBeCloseTo(BALANCE.pacing.sectorStep, 5);
        expect(lateStep).toBeLessThan(earlyStep);
    });

    it('computeWaveOscillation alternates between 10s push ramp and 4s lull relief', () => {
        const startPush = computeWaveOscillation(0);
        const midPush = computeWaveOscillation(300); // 5s into push
        const inLull = computeWaveOscillation(660);  // 11s (1s into 4s lull)

        expect(startPush.wavePhase).toBe('push');
        expect(midPush.wavePhase).toBe('push');
        expect(midPush.value).toBeGreaterThan(startPush.value);

        expect(inLull.wavePhase).toBe('lull');
        expect(inLull.value).toBeLessThan(0);

        const pushIntensity = computeIntensity({ sector: 2, sectorFrame: 500, phase: 'waves' });
        const lullIntensity = computeIntensity({ sector: 2, sectorFrame: 660, phase: 'waves' });
        expect(lullIntensity).toBeLessThan(pushIntensity);
    });

    it('computeAdaptiveOffset stays within [-0.12, +0.10], easing off on hits/1 HP and pushing after 30s untouched', () => {
        const hurtAt1Hp = computeAdaptiveOffset({
            playerHealth: 1,
            playerMaxHealth: 3,
            framesSinceHit: 10,
            hitPenalty: 0.10,
        });
        expect(hurtAt1Hp).toBeGreaterThanOrEqual(BALANCE.pacing.adaptiveMin);
        expect(hurtAt1Hp).toBeLessThan(0);

        const cruisingUntouched = computeAdaptiveOffset({
            playerHealth: 3,
            playerMaxHealth: 3,
            framesSinceHit: 60 * 60, // 60s without taking a hit
            hitPenalty: 0,
        });
        expect(cruisingUntouched).toBeLessThanOrEqual(BALANCE.pacing.adaptiveMax);
        expect(cruisingUntouched).toBeGreaterThan(0);
    });

    it('transitions through waves (75s) -> warning (2s) -> boss -> breather (6s) -> next sector', () => {
        resetPacingDirector(1);
        const waveFrames = BALANCE.pacing.sectorSeconds * 60;
        const warnFrames = BALANCE.pacing.warningSeconds * 60;
        const breatherFrames = BALANCE.pacing.breatherSeconds * 60;

        let warningTriggered = false;
        for (let f = 0; f < waveFrames; f++) {
            const act = stepPacingDirector({ activeEnemies: 0, bossActive: false });
            if (act.triggerWarning) warningTriggered = true;
        }
        expect(warningTriggered).toBe(true);
        expect(pacingState.phase).toBe('warning');

        let bossSpawned = false;
        for (let f = 0; f < warnFrames; f++) {
            const act = stepPacingDirector({ activeEnemies: 0, bossActive: false });
            if (act.spawnBoss) bossSpawned = true;
        }
        expect(bossSpawned).toBe(true);
        expect(pacingState.phase).toBe('boss');

        // Defeat the boss -> enters 6s breather -> advances to sector 2
        notifyBossDefeated();
        expect(pacingState.phase).toBe('breather');

        let advanced = false;
        for (let f = 0; f < breatherFrames; f++) {
            const act = stepPacingDirector({ activeEnemies: 0, bossActive: false });
            if (act.sectorAdvanced) advanced = true;
        }
        expect(advanced).toBe(true);
        expect(pacingState.sector).toBe(2);
        expect(pacingState.phase).toBe('waves');
    });

    it('enforces the enemy bullet soft cap so enemies hold fire when at or above cap', () => {
        game.initGame({ headless: true });
        const cap = computeEnemyBulletCap(pacingState.intensity);
        expect(cap).toBeGreaterThanOrEqual(BALANCE.caps.enemyBulletsMin);
        expect(cap).toBeLessThanOrEqual(BALANCE.caps.enemyBulletsMax);

        // Fill enemyBullets up to the cap
        game.enemyBullets.length = 0;
        for (let i = 0; i < cap; i++) {
            game.enemyBullets.push({ active: true, x: 10, y: 10, width: 8, height: 8, update() {}, draw() {} });
        }
        expect(canEnemyFire(game.enemyBullets.length, 1, pacingState.intensity)).toBe(false);

        const shooter = new Enemy(200, 120, 'default');
        shooter.shoot();
        expect(game.enemyBullets.length).toBe(cap); // Held fire: no new bullets added
    });

    it('keeps peak enemy bullets within the soft cap across a 3-minute simulation', async () => {
        const res = await runSimulation({ seed: 19, seconds: 180, god: true });
        expect(res.run.peakEnemyBullets).toBeLessThanOrEqual(BALANCE.caps.enemyBulletsMax);
        expect(res.run.kills).toBeGreaterThan(25);
    });
});
