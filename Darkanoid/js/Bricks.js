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
                this.bricks[c][r] = { x: 0, y: 0, status: 1, isBonus: false, bonusType: null };
            }
        }
    }

    reset() {
        this.yOffset = 0;
        for (let c = 0; c < BRICK_COLUMN_COUNT; c++) {
            for (let r = 0; r < BRICK_ROW_COUNT; r++) {
                this.bricks[c][r].status = 1;
                // 5% chance of being a bonus brick
                this.bricks[c][r].isBonus = Math.random() < 0.05;
                if (this.bricks[c][r].isBonus) {
                    this.bricks[c][r].bonusType = Math.random() < 0.5 ? 'POINTS' : 'LIFE';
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

                        // Animating border for bonus bricks
                        const time = Date.now() / 10;
                        const borderColor = `hsl(${time % 360}, 100%, 50%)`;

                        ctx.lineWidth = 5;
                        ctx.strokeStyle = borderColor;
                        ctx.lineJoin = 'round';
                        ctx.strokeRect(b.x, b.y, this.brickWidth, BRICK_HEIGHT);
                        ctx.lineWidth = 1; // Reset line width
                    } else {
                        const hue = (r * 40) % 360;
                        color = `hsl(${hue}, 70%, 50%)`;
                    }

                    ctx.beginPath();
                    ctx.rect(b.x, b.y, this.brickWidth, BRICK_HEIGHT);

                    // Glow effect
                    ctx.shadowBlur = b.isBonus ? 5 : 10;
                    ctx.shadowColor = color;

                    ctx.fillStyle = color;
                    ctx.fill();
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
        let clearedCount = 0;
        let totalBricks = BRICK_ROW_COUNT * BRICK_COLUMN_COUNT;


        let hitInfo = null;
        let bonusHit = false;
        let bonusType = null;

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
                    }
                } else {
                    clearedCount++;
                }
            }
        }

        // This logic is slightly flawed because it counts already cleared bricks + just cleared one.
        // We need to know if ALL are cleared.
        if (clearedCount + scoreIncrement === totalBricks) {
            allClear = true;
        }

        return { hit, scoreIncrement, allClear, hitInfo, bonusHit, bonusType };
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
}
