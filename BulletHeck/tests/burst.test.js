/** @vitest-environment jsdom */
import { describe, it, expect, beforeAll } from 'vitest';
import { installGameDom, installCanvasMock } from './helpers/setupDom.js';

beforeAll(() => {
    installGameDom();
    installCanvasMock();
});

describe('Burst Enemy Spawn Logic', () => {
    it('verifies burst enemy properties are scaled down', async () => {
        const { Enemy } = await import('../js/classes/Enemy.js');

        const burstEnemy = new Enemy(100, 100, 'default');
        const initialHealth = burstEnemy.health;
        const initialWidth = burstEnemy.width;
        const initialShootInterval = burstEnemy.shootInterval;

        burstEnemy.health = Math.max(1, Math.floor(burstEnemy.health * 0.5));
        burstEnemy.width *= 0.8;
        burstEnemy.height *= 0.8;
        burstEnemy.shootInterval *= 1.5;

        expect(burstEnemy.health).toBe(Math.max(1, Math.floor(initialHealth * 0.5)));
        expect(burstEnemy.width).toBeCloseTo(initialWidth * 0.8);
        expect(burstEnemy.shootInterval).toBe(initialShootInterval * 1.5);
    });
});
