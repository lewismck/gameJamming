
import { Bricks } from './Bricks.js';
import { BRICK_COLUMN_COUNT, BRICK_ROW_COUNT } from './Config.js';

// Mock Canvas
const canvas = { width: 800, height: 600 };
const bricks = new Bricks(canvas);

// Helper to clear all bricks
function clearAllBricks() {
    for (let c = 0; c < BRICK_COLUMN_COUNT; c++) {
        for (let r = 0; r < BRICK_ROW_COUNT; r++) {
            bricks.bricks[c][r].status = 0;
            bricks.bricks[c][r].isBomb = false;
        }
    }
}

// Scenario: 1 Bomb and 1 Neighbor. Hitting Bomb clears Neighbor.
console.log('--- Test: Last Hit Bomb Clear ---');
clearAllBricks();

// Setup:
// [ ][ ][ ]
// [ ][B][N]
// [ ][ ][ ]
// B = Bomb, N = Neighbor
// Let's put Bomb at middle, Neighbor to right.
const midC = Math.floor(BRICK_COLUMN_COUNT / 2);
const midR = Math.floor(BRICK_ROW_COUNT / 2);

// Bomb
bricks.bricks[midC][midR].status = 1;
bricks.bricks[midC][midR].isBomb = true;

// Neighbor
bricks.bricks[midC + 1][midR].status = 1;
bricks.bricks[midC + 1][midR].isBomb = false;

// Verify setup
let count = 0;
bricks.bricks.flat().forEach(b => count += b.status);
console.log(`Setup Active Bricks: ${count} (Expected: 2)`);

if (count !== 2) {
    console.error('Setup failed!');
    process.exit(1);
}

// Simulate Ball hitting the Bomb
const bombBrick = bricks.bricks[midC][midR];
// Center of bomb for collision
const ball = {
    x: bombBrick.x + 10,
    y: bombBrick.y + 10,
    radius: 5,
    dy: 5
};

// Check Collision
const result = bricks.checkCollision(ball);

console.log('Result:', JSON.stringify(result, null, 2));

// Verify
if (result.allClear === true) {
    console.log('SUCCESS: allClear is TRUE');
} else {
    console.error('FAILURE: allClear is FALSE');
    process.exit(1);
}

// Verify brick status
let remaining = 0;
bricks.bricks.flat().forEach(b => remaining += b.status);
console.log(`Remaining Bricks: ${remaining} (Expected: 0)`);

if (remaining !== 0) {
    console.error('FAILURE: Bricks were not cleared properly');
    process.exit(1);
}
