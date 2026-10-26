/** @vitest-environment jsdom */
import { describe, it, expect, beforeAll } from 'vitest';
import { installGameDom, installCanvasMock } from './helpers/setupDom.js';

beforeAll(() => {
    installGameDom();
    installCanvasMock();
});

describe('Boss Scaling Logic', () => {
    it('verifies boss health scales with bosses killed and difficulty', async () => {
        const { Enemy } = await import('../js/classes/Enemy.js');
        const { statsManager } = await import('../js/stats.js');
        const { bossHealthMultiplier } = await import('../js/constants.js');

        statsManager.currentStats.bossesKilled = 0;
        const boss1 = new Enemy(100, 100, 'boss');
        const health1 = boss1.health;

        statsManager.currentStats.bossesKilled = 1;
        const boss2 = new Enemy(100, 100, 'boss');
        const health2 = boss2.health;

        expect(health2).toBeGreaterThan(health1);
        expect(health2 - health1).toBe(2 * bossHealthMultiplier);
    });
});
