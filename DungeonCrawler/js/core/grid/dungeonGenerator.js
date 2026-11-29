import { Grid } from './Grid.js';
import { TILE } from './tiles.js';
import { findPath } from './pathfinding.js';

/**
 * Generate a dungeon layout. Faithful port of the prototype's generator, plus a
 * reachability guarantee (bug B4): layouts whose exit can't be reached are re-rolled,
 * and as a last resort a corridor is carved.
 * Walls / spike walls block; fire pits are crossable (deadly only at environment time).
 */
export function generateDungeon(rng, balance) {
    const { cols, rows } = balance.grid;
    const { maxRerolls } = balance.gen;

    let layout = null;
    for (let attempt = 0; attempt <= maxRerolls; attempt++) {
        layout = generateLayout(rng, balance, cols, rows);
        if (isExitReachable(layout)) return { ...layout, rerolls: attempt, carved: false };
    }
    carveCorridor(layout.grid, layout.start, layout.exit);
    return { ...layout, rerolls: maxRerolls, carved: true };
}

export function isExitReachable({ grid, start, exit }) {
    return findPath(grid, start, exit) !== null;
}

function generateLayout(rng, balance, cols, rows) {
    const gen = balance.gen;
    const grid = new Grid(cols, rows);
    const start = { x: rng.int(cols), y: rows - 1 };
    const exit = { x: rng.int(cols), y: 0 };
    const isStartOrExit = (x, y) => (x === start.x && y === start.y) || (x === exit.x && y === exit.y);

    grid.set(start.x, start.y, TILE.START);
    grid.set(exit.x, exit.y, TILE.EXIT);

    // Walls
    const walls = [];
    for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
            if (isStartOrExit(x, y)) continue;
            if (rng.chance(gen.wallChance)) {
                grid.set(x, y, TILE.WALL);
                walls.push({ x, y });
            }
        }
    }

    // Spike walls: shuffle wall candidates, convert the first N
    rng.shuffle(walls);
    for (let i = 0; i < Math.min(gen.spikeWalls, walls.length); i++) {
        grid.set(walls[i].x, walls[i].y, TILE.SPIKE_WALL);
    }

    // Chest (chance), on a random floor tile
    if (rng.chance(gen.chestChance)) {
        placeOnRandomFloor(rng, grid, gen.placementAttempts, isStartOrExit, (t) => {
            grid.set(t.x, t.y, TILE.CHEST);
            t.chest = rng.pick(gen.chestContents);
        });
    }

    // Fire pits: either a whole row, or 1-2 single pits
    if (rng.chance(gen.fireRowChance)) {
        const fy = rng.int(rows);
        for (let x = 0; x < cols; x++) {
            if (isStartOrExit(x, fy)) continue;
            grid.set(x, fy, TILE.FIRE_PIT);
        }
    } else {
        const count = gen.firePitsMin + rng.int(gen.firePitsMax - gen.firePitsMin + 1);
        let placed = 0;
        let attempts = 0;
        while (placed < count && attempts < gen.placementAttempts) {
            attempts++;
            const t = grid.get(rng.int(cols), rng.int(rows));
            if (t.type !== TILE.FLOOR || isStartOrExit(t.x, t.y)) continue;
            grid.set(t.x, t.y, TILE.FIRE_PIT);
            placed++;
        }
    }

    return { grid, start, exit };
}

function placeOnRandomFloor(rng, grid, attempts, isExcluded, place) {
    for (let i = 0; i < attempts; i++) {
        const t = grid.get(rng.int(grid.cols), rng.int(grid.rows));
        if (t.type !== TILE.FLOOR || isExcluded(t.x, t.y)) continue;
        place(t);
        return true;
    }
    return false;
}

function carveCorridor(grid, start, exit) {
    let { x, y } = start;
    while (x !== exit.x || y !== exit.y) {
        x += Math.sign(exit.x - x);
        y += Math.sign(exit.y - y);
        if (!grid.isWalkable(x, y)) grid.set(x, y, TILE.FLOOR);
    }
}
