/** @vitest-environment jsdom */
import { describe, it, expect } from 'vitest';
import { runSimulation } from './helpers/simulate.js';

describe('Headless balance simulation harness', () => {
    it('is deterministic for the same seed', async () => {
        const a = await runSimulation({ seed: 42, seconds: 45, god: true });
        await runSimulation({ seed: 9, seconds: 30, god: true }); // interleave a different run
        const b = await runSimulation({ seed: 42, seconds: 45, god: true });
        expect(a.run.kills).toBe(b.run.kills);
        expect(a.run.drops.total).toBe(b.run.drops.total);
        expect(a.score).toBe(b.score);
        expect(a.run.kills).toBeGreaterThan(0);
    });

    it('records telemetry for spawns, kills and drops through stepGame()', async () => {
        const r = await runSimulation({ seed: 3, seconds: 90, god: true });
        expect(r.frames).toBe(90 * 60);
        expect(r.run.frames).toBe(90 * 60);
        expect(r.run.peakEnemies).toBeGreaterThan(0);
        expect(r.run.peakEnemyBullets).toBeGreaterThan(0);
        // Every spawned power-up should be counted by type
        const byTypeSum = Object.values(r.run.drops.byType).reduce((s, n) => s + n, 0);
        expect(byTypeSum).toBe(r.run.drops.total);
    });

    it('Drop Director keeps overall drop rate controlled and never drops health at full HP', async () => {
        const r = await runSimulation({ seed: 11, seconds: 300, god: true });
        const dropRate = r.run.drops.total / Math.max(1, r.run.kills);
        // eslint-disable-next-line no-console
        console.info('[sim step-2]', JSON.stringify({
            kills: r.run.kills,
            drops: r.run.drops,
            dropRate: dropRate.toFixed(2),
            healthAtFull: r.run.dropsAtFullHp.healthBoost,
            hits: r.run.hits,
            bosses: r.run.bossesKilled,
            peakBullets: r.run.peakEnemyBullets,
        }));
        expect(r.run.dropsAtFullHp.healthBoost).toBe(0);
        expect(dropRate).toBeLessThan(0.35); // Down from ~0.68 in legacy
    });
});
