import { getRandomInt } from './utils.js';

export const TILE_TYPES = {
    FLOOR: 'floor',
    WALL: 'wall',
    START: 'start',
    EXIT: 'exit',
    SPIKE_WALL: 'spike-wall',
    CHEST: 'chest',
    FIRE_PIT: 'fire-pit'
};

export class Grid {
    constructor(rows, cols) {
        this.rows = rows;
        this.cols = cols;
        this.tiles = [];
        this.init();
    }

    init() {
        // Initialize with floors
        for (let y = 0; y < this.rows; y++) {
            const row = [];
            for (let x = 0; x < this.cols; x++) {
                row.push({ x, y, type: TILE_TYPES.FLOOR, entity: null, slimeTrailTurns: 0 });
            }
            this.tiles.push(row);
        }

        // Set Start and Exit
        var startX = Math.floor(Math.random() * this.cols);
        var exitX = Math.floor(Math.random() * this.cols);
        this.startPos = { x: startX, y: this.rows - 1 };
        this.exitPos = { x: exitX, y: 0 };

        this.setTileType(this.startPos.x, this.startPos.y, TILE_TYPES.START);
        this.setTileType(this.exitPos.x, this.exitPos.y, TILE_TYPES.EXIT);

        // Simple random walls for prototype
        this.generateWalls();
    }

    generateWalls() {
        // Add random walls, avoiding start and exit
        const wallCandidates = [];
        for (let y = 0; y < this.rows; y++) {
            for (let x = 0; x < this.cols; x++) {
                if ((x === this.startPos.x && y === this.startPos.y) ||
                    (x === this.exitPos.x && y === this.exitPos.y)) continue;

                // 20% chance of wall
                if (Math.random() < 0.2) {
                    this.setTileType(x, y, TILE_TYPES.WALL);
                    wallCandidates.push({ x, y });
                }
            }
        }

        // Convert approx 2 walls to Spike Walls
        // We Shuffle the candidates then pick first 2
        for (let i = wallCandidates.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [wallCandidates[i], wallCandidates[j]] = [wallCandidates[j], wallCandidates[i]];
        }

        const numSpikeWalls = Math.min(2, wallCandidates.length);
        for (let i = 0; i < numSpikeWalls; i++) {
            const w = wallCandidates[i];
            this.setTileType(w.x, w.y, TILE_TYPES.SPIKE_WALL);
        }

        this.spawnChest();
        this.spawnFirePit();
    }

    spawnFirePit() {
        // 50% chance for an entire row to be fire pits
        if (Math.random() < 0.5) {
            const fireRowY = Math.floor(Math.random() * this.rows);
            for (let x = 0; x < this.cols; x++) {
                // Do not replace start or end tile
                if ((x === this.startPos.x && fireRowY === this.startPos.y) ||
                    (x === this.exitPos.x && fireRowY === this.exitPos.y)) {
                    continue;
                }
                this.setTileType(x, fireRowY, TILE_TYPES.FIRE_PIT);
            }
            return;
        }

        let maxPits = Math.floor(Math.random() * 2 + 1); // 1 or 2
        let pitsPlaced = 0;
        let attempts = 0;

        while (pitsPlaced < maxPits && attempts < 50) {
            attempts++;
            const x = Math.floor(Math.random() * this.cols);
            const y = Math.floor(Math.random() * this.rows);

            // Must be valid, existing floor
            if (!this.isValid(x, y)) continue;
            const tile = this.getTile(x, y);

            // Don't overwrite walls, start, exit, spike walls, chest
            if (tile.type !== TILE_TYPES.FLOOR) continue;
            if ((x === this.startPos.x && y === this.startPos.y) ||
                (x === this.exitPos.x && y === this.exitPos.y)) continue;

            // Place Fire Pit
            this.setTileType(x, y, TILE_TYPES.FIRE_PIT);
            pitsPlaced++;
        }
    }

    spawnChest() {
        // 50% chance
        if (Math.random() < 0.5) return;

        let placed = false;
        let attempts = 0;

        while (!placed && attempts < 50) {
            attempts++;
            const x = Math.floor(Math.random() * this.cols);
            const y = Math.floor(Math.random() * this.rows);

            // Must be valid, existing floor
            if (!this.isValid(x, y)) continue;
            const tile = this.getTile(x, y);

            // Don't overwrite walls, start, exit
            if (tile.type !== TILE_TYPES.FLOOR) continue;
            if ((x === this.startPos.x && y === this.startPos.y) ||
                (x === this.exitPos.x && y === this.exitPos.y)) continue;

            // Place Chest
            this.setTileType(x, y, TILE_TYPES.CHEST);
            // Assign content
            tile.chestContent = Math.random() < 0.5 ? 'health' : 'fireball';
            placed = true;

        }
    }

    setTileType(x, y, type) {
        if (this.isValid(x, y)) {
            this.tiles[y][x].type = type;
        }
    }

    getTile(x, y) {
        if (this.isValid(x, y)) {
            return this.tiles[y][x];
        }
        return null;
    }

    addSlimeTrail(x, y) {
        if (this.isValid(x, y)) {
            // Lasts for current turn + 2 more turns = 3 cycles?
            // "stays on the tile for 2 more turns"
            this.tiles[y][x].slimeTrailTurns = 3;
        }
    }

    processEnvironment() {
        // Decay slime trails
        for (let y = 0; y < this.rows; y++) {
            for (let x = 0; x < this.cols; x++) {
                const tile = this.tiles[y][x];
                if (tile.slimeTrailTurns > 0) {
                    tile.slimeTrailTurns--;
                }
            }
        }
    }

    getReachableTiles(startX, startY, maxDistance) {
        const reachable = [];
        const visited = new Set();
        const queue = [{ x: startX, y: startY, dist: 0 }];
        visited.add(`${startX},${startY}`);

        while (queue.length > 0) {
            const current = queue.shift();

            if (current.dist > 0) {
                reachable.push({ x: current.x, y: current.y, dist: current.dist });
            }

            if (current.dist < maxDistance) {
                const neighbors = [
                    { x: current.x, y: current.y - 1 },
                    { x: current.x, y: current.y + 1 },
                    { x: current.x - 1, y: current.y },
                    { x: current.x + 1, y: current.y },
                    // Diagonals
                    { x: current.x - 1, y: current.y - 1 },
                    { x: current.x + 1, y: current.y - 1 },
                    { x: current.x - 1, y: current.y + 1 },
                    { x: current.x + 1, y: current.y + 1 }
                ];

                for (const n of neighbors) {
                    if (this.isValid(n.x, n.y) && !visited.has(`${n.x},${n.y}`)) {
                        const tile = this.getTile(n.x, n.y);
                        if (tile.type !== TILE_TYPES.WALL && tile.type !== TILE_TYPES.SPIKE_WALL) {
                            visited.add(`${n.x},${n.y}`);
                            queue.push({ x: n.x, y: n.y, dist: current.dist + 1 });
                        }
                    }
                }
            }
        }
        return reachable;
    }

    getPath(startX, startY, targetX, targetY) {
        // BFS to find path
        const queue = [{ x: startX, y: startY, path: [] }];
        const visited = new Set();
        visited.add(`${startX},${startY}`);

        while (queue.length > 0) {
            const { x, y, path } = queue.shift();

            if (x === targetX && y === targetY) {
                return path;
            }

            const neighbors = [
                { x: x, y: y - 1 },
                { x: x, y: y + 1 },
                { x: x - 1, y: y },
                { x: x + 1, y: y },
                // Diagonals
                { x: x - 1, y: y - 1 },
                { x: x + 1, y: y - 1 },
                { x: x - 1, y: y + 1 },
                { x: x + 1, y: y + 1 }
            ];

            for (const n of neighbors) {
                if (this.isValid(n.x, n.y) && !visited.has(`${n.x},${n.y}`)) {
                    const tile = this.getTile(n.x, n.y);
                    if (tile.type !== TILE_TYPES.WALL && tile.type !== TILE_TYPES.SPIKE_WALL) {
                        visited.add(`${n.x},${n.y}`);
                        queue.push({
                            x: n.x,
                            y: n.y,
                            path: [...path, { x: n.x, y: n.y }]
                        });
                    }
                }
            }
        }
        return null; // No path found
    }

    isValid(x, y) {
        return x >= 0 && x < this.cols && y >= 0 && y < this.rows;
    }
}
