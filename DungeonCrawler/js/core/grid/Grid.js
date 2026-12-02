import { TILE, isWalkableType, blocksLOSType } from './tiles.js';

// Neighbour order matches the original prototype (N, S, W, E, NW, NE, SW, SE)
// so BFS tie-breaking (and therefore enemy routes) is unchanged.
export const DIRS4 = [
    [0, -1],
    [0, 1],
    [-1, 0],
    [1, 0],
];
export const DIRS8 = [...DIRS4, [-1, -1], [1, -1], [-1, 1], [1, 1]];

export class Grid {
    constructor(cols, rows) {
        this.cols = cols;
        this.rows = rows;
        this.tiles = [];
        for (let y = 0; y < rows; y++) {
            const row = [];
            for (let x = 0; x < cols; x++) {
                row.push({ x, y, type: TILE.FLOOR, slimeTurns: 0, chest: null, pulsing: false });
            }
            this.tiles.push(row);
        }
    }

    inBounds(x, y) {
        return x >= 0 && x < this.cols && y >= 0 && y < this.rows;
    }

    get(x, y) {
        return this.inBounds(x, y) ? this.tiles[y][x] : null;
    }

    set(x, y, type) {
        const t = this.get(x, y);
        if (t) {
            t.type = type;
            if (type !== TILE.CHEST) t.chest = null;
            if (type !== TILE.FIRE_PIT) t.pulsing = false;
        }
    }

    isWalkable(x, y) {
        const t = this.get(x, y);
        return !!t && isWalkableType(t.type);
    }

    blocksLOS(x, y) {
        const t = this.get(x, y);
        return !t || blocksLOSType(t.type);
    }

    forEach(fn) {
        for (const row of this.tiles) for (const t of row) fn(t);
    }

    tilesOfType(type) {
        const out = [];
        this.forEach((t) => {
            if (t.type === type) out.push(t);
        });
        return out;
    }

    neighbors(x, y, dirs = DIRS8) {
        const out = [];
        for (const [dx, dy] of dirs) {
            const nx = x + dx;
            const ny = y + dy;
            if (this.inBounds(nx, ny)) out.push({ x: nx, y: ny });
        }
        return out;
    }
}
