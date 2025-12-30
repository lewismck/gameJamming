import {
    BRICK_ROW_COUNT,
    BRICK_COLUMN_COUNT,
    BRICK_PADDING,
    BRICK_OFFSET_TOP,
    BRICK_HEIGHT,
    ALL_BRICKS_PADDING
} from './Config.js';

export class Bricks {
    constructor(canvas) {
        this.canvas = canvas;
        this.bricks = [];
        this.brickWidth = 0;
        this.offsetLeft = 0;
        this.yOffset = 0;

        this.setup();
    }

    setup() {
        this.bricks = [];
        for (let c = 0; c < BRICK_COLUMN_COUNT; c++) {
            this.bricks[c] = [];
            for (let r = 0; r < BRICK_ROW_COUNT; r++) {
                this.bricks[c][r] = { x: 0, y: 0, status: 1, isBonus: false, bonusType: null, isBomb: false };
            }
        }
    }

    reset() {
        this.yOffset = 0;

        const patterns = ['FULL', 'DIAMOND', 'PYRAMID', 'CHECKERBOARD', 'COLUMNS', 'FRAME'];
        const patternChoice = Math.random();
        const selectedPattern = patternChoice > 0.7
            ? 'FULL'
            : patterns[Math.floor(Math.random() * patterns.length)];

        const centerC = Math.floor(BRICK_COLUMN_COUNT / 2);
        const centerR = Math.floor(BRICK_ROW_COUNT / 2);

        for (let c = 0; c < BRICK_COLUMN_COUNT; c++) {
            for (let r = 0; r < BRICK_ROW_COUNT; r++) {
                let isActive = false;

                switch (selectedPattern) {
                    case 'FULL':
                        isActive = true;
                        break;
                    case 'DIAMOND':
                        // Distance from center <= radius
                        if (Math.abs(c - centerC) + Math.abs(r - centerR) <= 2) {
                            isActive = true;
                        }
                        break;
                    case 'PYRAMID':
                        // Width increases with row index
                        if (Math.abs(c - centerC) <= r) {
                            isActive = true;
                        }
                        break;
                    case 'CHECKERBOARD':
                        if ((c + r) % 2 === 0) {
                            isActive = true;
                        }
                        break;
                    case 'COLUMNS':
                        if (c % 2 === 0) {
                            isActive = true;
                        }
                        break;
                    case 'FRAME':
                        // Outer edge or center point
                        if (r === 0 || r === BRICK_ROW_COUNT - 1 || c === 0 || c === BRICK_COLUMN_COUNT - 1 || (c === centerC && r === centerR)) {
                            isActive = true;
                        }
                        break;
                    default:
                        isActive = true;
                }

                this.bricks[c][r].status = isActive ? 1 : 0;
                this.bricks[c][r].isBonus = false;
                this.bricks[c][r].bonusType = null;
                this.bricks[c][r].isBomb = false;

                // Only assign specials if brick is active
                if (isActive) {
                    // 5% chance of being a bonus brick
                    // 5% chance of being a bomb brick (independent)
                    const rand = Math.random();
                    if (rand < 0.05) {
                        this.bricks[c][r].isBonus = true;
                        this.bricks[c][r].bonusType = Math.random() < 0.5 ? 'LIFE' : 'POINTS';
                    } else if (rand < 0.10) {
                        this.bricks[c][r].isBomb = true;
                    }
                }
            }
        }
        this.resize(); // Ensure positions are reset
    }

    resize() {
        const totalPaddingBetween = (BRICK_COLUMN_COUNT - 1) * BRICK_PADDING;
        const availableWidth = this.canvas.width - (2 * ALL_BRICKS_PADDING) - totalPaddingBetween;
        this.brickWidth = Math.floor(availableWidth / BRICK_COLUMN_COUNT);

        const totalRowWidth = (BRICK_COLUMN_COUNT * this.brickWidth) + totalPaddingBetween;
        this.offsetLeft = (this.canvas.width - totalRowWidth) / 2;

        // Recalculate positions
        for (let c = 0; c < BRICK_COLUMN_COUNT; c++) {
            for (let r = 0; r < BRICK_ROW_COUNT; r++) {
                const brickX = c * (this.brickWidth + BRICK_PADDING) + this.offsetLeft;
                const brickY = r * (BRICK_HEIGHT + BRICK_PADDING) + BRICK_OFFSET_TOP + this.yOffset;
                this.bricks[c][r].x = brickX;
                this.bricks[c][r].y = brickY;
            }
        }
    }

    draw(ctx) {
        for (let c = 0; c < BRICK_COLUMN_COUNT; c++) {
            for (let r = 0; r < BRICK_ROW_COUNT; r++) {
                if (this.bricks[c][r].status === 1) {
                    const b = this.bricks[c][r];
                    let color;

                    if (b.isBonus) {
                        color = '#FFD700';

                        // border for bonus bricks
                        const time = Date.now() / 10;
                        const borderColor = `hsl(${time % 360}, 100%, 50%)`;

                        ctx.lineWidth = 5;
                        ctx.strokeStyle = borderColor;
                        ctx.lineJoin = 'round';
                        ctx.strokeRect(b.x, b.y, this.brickWidth, BRICK_HEIGHT);
                        ctx.lineWidth = 1; // Reset line width
                    } else if (b.isBomb) {
                        color = '#FF4136'; // Red

                        // Pulse effect for bomb
                        const time = Date.now() / 15;
                        const glow = Math.abs(Math.sin(time)) * 10 + 5;

                        ctx.shadowBlur = glow;
                        ctx.shadowColor = '#FF0000';
                    } else {
                        const hue = (r * 40) % 360;
                        color = `hsl(${hue}, 70%, 50%)`;
                    }

                    ctx.beginPath();
                    ctx.rect(b.x, b.y, this.brickWidth, BRICK_HEIGHT);

                    // Glow effect for non-bomb (bomb sets its own shadow above)
                    if (!b.isBomb) {
                        ctx.shadowBlur = b.isBonus ? 5 : 10;
                        ctx.shadowColor = color;
                    }

                    ctx.fillStyle = color;
                    ctx.fill();

                    if (b.isBomb) {
                        ctx.fillStyle = 'rgba(0,0,0,0.5)';
                        ctx.font = '16px Arial';
                        ctx.textAlign = 'center';
                        ctx.textBaseline = 'middle';
                        ctx.fillText('💣', b.x + this.brickWidth / 2, b.y + BRICK_HEIGHT / 2);
                    }

                    ctx.closePath();

                    // Reset shadow
                    ctx.shadowBlur = 0;
                    ctx.shadowColor = 'transparent';
                }
            }
        }
    }

    // Helper for Ball trajectory
    isBrickAt(x, y) {
        for (let c = 0; c < BRICK_COLUMN_COUNT; c++) {
            for (let r = 0; r < BRICK_ROW_COUNT; r++) {
                const b = this.bricks[c][r];
                if (b.status === 1) {
                    if (x > b.x && x < b.x + this.brickWidth && y > b.y && y < b.y + BRICK_HEIGHT) {
                        return true;
                    }
                }
            }
        }
        return false;
    }

    checkCollision(ball) {
        let hit = false;
        let scoreIncrement = 0;
        let allClear = false;

        let hitInfo = null;
        let bonusHit = false;
        let bonusType = null;
        let isBomb = false;

        for (let c = 0; c < BRICK_COLUMN_COUNT; c++) {
            for (let r = 0; r < BRICK_ROW_COUNT; r++) {
                const b = this.bricks[c][r];
                if (b.status === 1) {
                    if (ball.x > b.x && ball.x < b.x + this.brickWidth && ball.y > b.y && ball.y < b.y + BRICK_HEIGHT) {
                        ball.dy = -ball.dy;
                        b.status = 0;
                        scoreIncrement++;
                        hit = true;

                        if (b.isBonus) {
                            bonusHit = true;
                            bonusType = b.bonusType;
                        }

                        // Capture hit info for explosion
                        let color;
                        if (b.isBonus) {
                            color = '#FFD700';
                        } else {
                            const hue = (r * 40) % 360;
                            color = `hsl(${hue}, 70%, 50%)`;
                        }

                        hitInfo = {
                            x: b.x + this.brickWidth / 2,
                            y: b.y + BRICK_HEIGHT / 2,
                            color: color
                        };

                        if (b.isBomb) {
                            const explosionResult = this.triggerExplosion(c, r);
                            scoreIncrement += explosionResult.scoreAdded;
                            isBomb = true;
                        }
                    }
                }
            }
        }

        // Check for all clear by counting active bricks
        let activeBrickCount = 0;
        for (let c = 0; c < BRICK_COLUMN_COUNT; c++) {
            for (let r = 0; r < BRICK_ROW_COUNT; r++) {
                if (this.bricks[c][r].status === 1) {
                    activeBrickCount++;
                }
            }
        }

        if (activeBrickCount === 0) {
            allClear = true;
        }

        return { hit, scoreIncrement, allClear, hitInfo, bonusHit, bonusType, isBomb };
    }

    shiftDown() {
        this.yOffset += BRICK_HEIGHT + BRICK_PADDING;
        for (let c = 0; c < BRICK_COLUMN_COUNT; c++) {
            for (let r = 0; r < BRICK_ROW_COUNT; r++) {
                this.bricks[c][r].y += (BRICK_HEIGHT + BRICK_PADDING);
            }
        }
    }

    getLowestY() {
        let lowest = 0;
        for (let c = 0; c < BRICK_COLUMN_COUNT; c++) {
            for (let r = 0; r < BRICK_ROW_COUNT; r++) {
                if (this.bricks[c][r].status === 1) {
                    const bottomY = this.bricks[c][r].y + BRICK_HEIGHT;
                    if (bottomY > lowest) {
                        lowest = bottomY;
                    }
                }
            }
        }
        return lowest;
    }

    triggerExplosion(centerC, centerR) {
        let scoreAdded = 0;
        let count = 0;

        // 3x3 Grid
        for (let c = centerC - 1; c <= centerC + 1; c++) {
            for (let r = centerR - 1; r <= centerR + 1; r++) {
                if (c >= 0 && c < BRICK_COLUMN_COUNT && r >= 0 && r < BRICK_ROW_COUNT) {
                    const b = this.bricks[c][r];
                    // If it's active and NOT the center one
                    if (c === centerC && r === centerR) continue;

                    if (b.status === 1) {
                        b.status = 0;
                        scoreAdded++;
                        count++;

                        // Recursive explosion!
                        if (b.isBomb) {
                            const recursive = this.triggerExplosion(c, r);
                            scoreAdded += recursive.scoreAdded;
                            count += recursive.count;
                        }
                    }
                }
            }
        }
        return { scoreAdded, count };
    }
}
