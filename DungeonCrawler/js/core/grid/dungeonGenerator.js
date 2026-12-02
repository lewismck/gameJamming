import { Grid } from './Grid.js';
import { TILE } from './tiles.js';
import { findPath } from './pathfinding.js';

export const ROOM_TEMPLATES = Object.freeze([
    'pillars',
    'twinBridges',
    'centralVault',
    'gauntlet',
    'chambers',
    'openScatter',
]);

/**
 * Generate a dungeon layout blending curated architectural templates with procedural
 * variety and a reachability guarantee (bug B4).
 * Fire rows are restricted to interior rows (2..rows-3) and marked `pulsing: true`.
 */
export function generateDungeon(rng, balance, modifier = null) {
    const { cols, rows } = balance.grid;
    const { maxRerolls } = balance.gen;

    let layout = null;
    for (let attempt = 0; attempt <= maxRerolls; attempt++) {
        layout = generateLayout(rng, balance, cols, rows, modifier);
        if (isExitReachable(layout)) return { ...layout, rerolls: attempt, carved: false };
    }
    carveCorridor(layout.grid, layout.start, layout.exit);
    return { ...layout, rerolls: maxRerolls, carved: true };
}

/**
 * Generate the symmetrical Floor 5 Arch-Lich Sanctum boss arena.
 * Features cover pillars, flanking Spike Walls, twin always-hot Fire Pits,
 * and an emergency side chest.
 */
export function generateBossArena(rng, balance) {
    const { cols, rows } = balance.grid;
    const grid = new Grid(cols, rows);
    const midX = Math.floor(cols / 2);
    const start = { x: midX, y: rows - 1 };
    const exit = { x: midX, y: 0 };

    grid.set(start.x, start.y, TILE.START);
    grid.set(exit.x, exit.y, TILE.EXIT);

    // 4 cover pillars
    for (const [wx, wy] of [
        [2, 3],
        [6, 3],
        [2, 7],
        [6, 7],
    ]) {
        grid.set(wx, wy, TILE.WALL);
    }

    // Flanking Spike Walls
    grid.set(1, 5, TILE.SPIKE_WALL);
    grid.set(7, 5, TILE.SPIKE_WALL);

    // Twin always-hot Fire Pits for knockback combos
    for (const [fx, fy] of [
        [2, 5],
        [6, 5],
    ]) {
        grid.set(fx, fy, TILE.FIRE_PIT);
        grid.get(fx, fy).pulsing = false;
    }

    // Emergency chest on left or right wing
    const cx = rng.chance(0.5) ? 0 : cols - 1;
    const cy = Math.max(1, rows - 3);
    grid.set(cx, cy, TILE.CHEST);
    grid.get(cx, cy).chest = rng.pick(balance.gen.chestContents);

    return { grid, start, exit, template: 'bossSanctum', rerolls: 0, carved: false };
}

export function isExitReachable({ grid, start, exit }) {
    return findPath(grid, start, exit) !== null;
}

function setWallCoords(grid, coords, isExcluded, walls) {
    for (const [x, y] of coords) {
        if (!grid.inBounds(x, y) || isExcluded(x, y)) continue;
        grid.set(x, y, TILE.WALL);
        walls.push({ x, y });
    }
}

function applyTemplateWalls(rng, grid, template, isExcluded, gen) {
    const walls = [];
    const { cols, rows } = grid;

    switch (template) {
        case 'pillars': {
            setWallCoords(
                grid,
                [
                    [2, 3],
                    [6, 3],
                    [2, 7],
                    [6, 7],
                ],
                isExcluded,
                walls,
            );
            for (let y = 1; y < rows - 1; y++) {
                for (let x = 0; x < cols; x++) {
                    if (isExcluded(x, y) || grid.get(x, y).type !== TILE.FLOOR) continue;
                    if (rng.chance(0.07)) {
                        grid.set(x, y, TILE.WALL);
                        walls.push({ x, y });
                    }
                }
            }
            break;
        }
        case 'twinBridges': {
            const bridgeRow = Math.floor(rows / 2);
            const coords = [];
            for (let x = 0; x < cols; x++) {
                if (x !== 2 && x !== 6) coords.push([x, bridgeRow]);
            }
            coords.push([3, 2], [5, 2], [3, rows - 3], [5, rows - 3]);
            setWallCoords(grid, coords, isExcluded, walls);
            break;
        }
        case 'centralVault': {
            const mx = Math.floor(cols / 2);
            const my = Math.floor(rows / 2);
            setWallCoords(
                grid,
                [
                    [mx - 1, my - 1],
                    [mx, my - 1],
                    [mx + 1, my - 1],
                    [mx - 1, my + 1],
                    [mx, my + 1],
                    [mx + 1, my + 1],
                    [1, 3],
                    [cols - 2, 3],
                    [1, rows - 4],
                    [cols - 2, rows - 4],
                ],
                isExcluded,
                walls,
            );
            break;
        }
        case 'gauntlet': {
            setWallCoords(
                grid,
                [
                    [1, 3],
                    [2, 3],
                    [3, 3],
                    [5, 5],
                    [6, 5],
                    [7, 5],
                    [1, 7],
                    [2, 7],
                    [3, 7],
                ],
                isExcluded,
                walls,
            );
            break;
        }
        case 'chambers': {
            setWallCoords(
                grid,
                [
                    [3, 2],
                    [3, 3],
                    [3, 7],
                    [3, 8],
                    [5, 2],
                    [5, 3],
                    [5, 7],
                    [5, 8],
                ],
                isExcluded,
                walls,
            );
            break;
        }
        case 'openScatter':
        default: {
            for (let y = 0; y < rows; y++) {
                for (let x = 0; x < cols; x++) {
                    if (isExcluded(x, y)) continue;
                    if (rng.chance(gen.wallChance)) {
                        grid.set(x, y, TILE.WALL);
                        walls.push({ x, y });
                    }
                }
            }
            break;
        }
    }

    return walls;
}

function generateLayout(rng, balance, cols, rows, modifier = null) {
    const gen = balance.gen;
    const overrides = modifier?.genOverrides || {};
    const template = modifier?.template || rng.pick(ROOM_TEMPLATES);

    const grid = new Grid(cols, rows);
    const start = { x: rng.int(cols), y: rows - 1 };
    const exit = { x: rng.int(cols), y: 0 };
    const isStartOrExit = (x, y) => (x === start.x && y === start.y) || (x === exit.x && y === exit.y);

    grid.set(start.x, start.y, TILE.START);
    grid.set(exit.x, exit.y, TILE.EXIT);

    // 1. Walls from curated template + Spike Wall conversions
    const walls = applyTemplateWalls(rng, grid, template, isStartOrExit, gen);
    rng.shuffle(walls);
    const spikeTarget = gen.spikeWalls + (overrides.extraSpikes ?? 0);
    for (let i = 0; i < Math.min(spikeTarget, walls.length); i++) {
        grid.set(walls[i].x, walls[i].y, TILE.SPIKE_WALL);
    }

    // 2. Chests
    const chestCount =
        overrides.chestCount ?? (rng.chance(gen.chestChance) ? 1 : 0);
    for (let c = 0; c < chestCount; c++) {
        let placed = false;
        if (c === 0 && template === 'centralVault') {
            const centerTile = grid.get(Math.floor(cols / 2), Math.floor(rows / 2));
            if (centerTile && centerTile.type === TILE.FLOOR) {
                grid.set(centerTile.x, centerTile.y, TILE.CHEST);
                centerTile.chest = rng.pick(gen.chestContents);
                placed = true;
            }
        }
        if (!placed) {
            placeOnRandomFloor(
                rng,
                grid,
                gen.placementAttempts,
                (x, y) => isStartOrExit(x, y) || y === 0 || y === rows - 1,
                (t) => {
                    grid.set(t.x, t.y, TILE.CHEST);
                    t.chest = rng.pick(gen.chestContents);
                },
            );
        }
    }

    // 3. Fire pits: pulsing interior row OR always-hot scattered pits
    const extraFirePits = overrides.extraFirePits ?? 0;
    const minInteriorRow = 2;
    const maxInteriorRow = Math.max(minInteriorRow, rows - 3);
    if (!extraFirePits && rng.chance(gen.fireRowChance)) {
        const fy = minInteriorRow + rng.int(maxInteriorRow - minInteriorRow + 1);
        for (let x = 0; x < cols; x++) {
            const tile = grid.get(x, fy);
            if (!tile || tile.type !== TILE.FLOOR || isStartOrExit(x, fy)) continue;
            grid.set(x, fy, TILE.FIRE_PIT);
            tile.pulsing = true;
        }
    } else {
        const count =
            gen.firePitsMin +
            rng.int(gen.firePitsMax - gen.firePitsMin + 1) +
            extraFirePits;
        let placed = 0;
        let attempts = 0;
        while (placed < count && attempts < gen.placementAttempts * 2) {
            attempts++;
            const x = rng.int(cols);
            const y = 1 + rng.int(Math.max(1, rows - 2));
            const t = grid.get(x, y);
            if (!t || t.type !== TILE.FLOOR || isStartOrExit(t.x, t.y)) continue;
            grid.set(t.x, t.y, TILE.FIRE_PIT);
            t.pulsing = false;
            placed++;
        }
    }

    return { grid, start, exit, template };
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
