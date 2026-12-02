import { describe, it, expect } from 'vitest';
import { BALANCE } from '../js/config/balance.js';
import { createRng } from '../js/core/rng.js';
import { TILE } from '../js/core/grid/tiles.js';
import { generateDungeon, isExitReachable } from '../js/core/grid/dungeonGenerator.js';

describe('dungeonGenerator', () => {
    it('guarantees start/exit rows, reachability (B4), spike cap, and bounds across 500 seeds', () => {
        let chests = 0;
        let fireRows = 0;

        for (let seed = 1; seed <= 500; seed++) {
            const layout = generateDungeon(createRng(seed), BALANCE);
            const { grid, start, exit } = layout;

            expect(start.y).toBe(BALANCE.grid.rows - 1);
            expect(exit.y).toBe(0);
            expect(grid.get(start.x, start.y).type).toBe(TILE.START);
            expect(grid.get(exit.x, exit.y).type).toBe(TILE.EXIT);
            expect(isExitReachable(layout)).toBe(true);

            const spikeWalls = grid.tilesOfType(TILE.SPIKE_WALL);
            expect(spikeWalls.length).toBeLessThanOrEqual(BALANCE.gen.spikeWalls);

            const chestTiles = grid.tilesOfType(TILE.CHEST);
            expect(chestTiles.length).toBeLessThanOrEqual(1);
            if (chestTiles.length === 1) {
                chests++;
                expect(['health', 'fireball']).toContain(chestTiles[0].chest);
            }

            const firePits = grid.tilesOfType(TILE.FIRE_PIT);
            expect(firePits.length).toBeGreaterThanOrEqual(2);
            const pulsing = firePits.filter((t) => t.pulsing);
            if (pulsing.length > 0) {
                fireRows++;
                for (const p of pulsing) {
                    expect(p.y).toBeGreaterThanOrEqual(2);
                    expect(p.y).toBeLessThanOrEqual(BALANCE.grid.rows - 3);
                }
            }
        }

        // Sanity-check probability distributions (~85% chest, ~40% pulsing fire row)
        expect(chests).toBeGreaterThan(375);
        expect(chests).toBeLessThan(475);
        expect(fireRows).toBeGreaterThan(140);
        expect(fireRows).toBeLessThan(260);
    });

    it('is deterministic for a given seed', () => {
        const a = generateDungeon(createRng(4242), BALANCE);
        const b = generateDungeon(createRng(4242), BALANCE);
        expect(a.start).toEqual(b.start);
        expect(a.exit).toEqual(b.exit);
        expect(a.grid.tiles).toEqual(b.grid.tiles);
    });
});
