import { getRandomInt } from './utils.js';

export const TILE_TYPES = {
    FLOOR: 'floor',
    WALL: 'wall',
    START: 'start',
    EXIT: 'exit'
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
                row.push({ x, y, type: TILE_TYPES.FLOOR, entity: null });
            }
            this.tiles.push(row);
        }

        // Set Start and Exit
        this.startPos = { x: Math.floor(this.cols / 2), y: this.rows - 1 };
        this.exitPos = { x: Math.floor(this.cols / 2), y: 0 };

        this.setTileType(this.startPos.x, this.startPos.y, TILE_TYPES.START);
        this.setTileType(this.exitPos.x, this.exitPos.y, TILE_TYPES.EXIT);

        // Simple random walls for prototype
        this.generateWalls();
    }

    generateWalls() {
        // Add random walls, avoiding start and exit
        for (let y = 0; y < this.rows; y++) {
            for (let x = 0; x < this.cols; x++) {
                if ((x === this.startPos.x && y === this.startPos.y) ||
                    (x === this.exitPos.x && y === this.exitPos.y)) continue;

                // 20% chance of wall
                if (Math.random() < 0.2) {
                    this.setTileType(x, y, TILE_TYPES.WALL);
                }
            }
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

    isValid(x, y) {
        return x >= 0 && x < this.cols && y >= 0 && y < this.rows;
    }
}
