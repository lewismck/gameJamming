import { describe, it, expect } from 'vitest';
import { Grid } from '../js/core/grid/Grid.js';
import { TILE } from '../js/core/grid/tiles.js';
import { reachable, findPath } from '../js/core/grid/pathfinding.js';

describe('pathfinding', () => {
    it('moves 8-ways and respects distance cap', () => {
        const grid = new Grid(5, 5);
        const tiles = reachable(grid, { x: 2, y: 2 }, 1);
        expect(tiles).toHaveLength(8);
        expect(tiles.every((t) => t.dist === 1)).toBe(true);
    });

    it('blocks walls and spike walls while permitting diagonal cuts around floor', () => {
        const grid = new Grid(5, 5);
        grid.set(2, 1, TILE.WALL);
        grid.set(2, 2, TILE.SPIKE_WALL);
        grid.set(2, 3, TILE.WALL);
        // Full vertical barrier? Rows 0 and 4 are still open!
        const path = findPath(grid, { x: 1, y: 2 }, { x: 3, y: 2 });
        expect(path).not.toBeNull();
        for (const step of path) {
            expect(grid.isWalkable(step.x, step.y)).toBe(true);
        }
    });

    it('returns null when target is completely walled off', () => {
        const grid = new Grid(5, 5);
        for (let y = 0; y < 5; y++) grid.set(2, y, TILE.WALL);
        expect(findPath(grid, { x: 0, y: 0 }, { x: 4, y: 4 })).toBeNull();
    });

    it('returns shortest diagonal path length', () => {
        const grid = new Grid(5, 5);
        const path = findPath(grid, { x: 0, y: 0 }, { x: 3, y: 3 });
        expect(path).toHaveLength(3);
        expect(path[2]).toEqual({ x: 3, y: 3 });
    });
});
