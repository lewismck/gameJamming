import {
    BRICK_ROW_COUNT,
    BRICK_COLUMN_COUNT,
    BRICK_PADDING,
    BRICK_OFFSET_TOP,
    BRICK_HEIGHT,
    ALL_BRICKS_PADDING,
    BRICK_MOVEMENT_SPEED
} from './Config.js';

export class Bricks {
    constructor(canvas, eventEmitter) {
        this.canvas = canvas;
        this.eventEmitter = eventEmitter;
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
                this.bricks[c][r] = {
                    x: 0,
                    y: 0,
                    status: 1,
                    isBonus: false,
                    bonusType: null,
                    isBomb: false,
                    isMultiball: false,
                    dx: (Math.random() < 0.5 ? -1 : 1) * BRICK_MOVEMENT_SPEED
                };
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

        let multiballCount = 0;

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
                this.bricks[c][r].isMultiball = false;

                // Only assign specials if brick is active
                if (isActive) {
                    // 5% chance of being a bonus brick
                    // 5% chance of being a bomb brick (independent)
                    // 2% chance of being a multiball brick
                    const rand = Math.random();
                    if (rand < 0.05) {
                        this.bricks[c][r].isBonus = true;
                        this.bricks[c][r].bonusType = Math.random() < 0.5 ? 'LIFE' : 'POINTS';
                    } else if (rand < 0.10) {
                        this.bricks[c][r].isBomb = true;
                    } else if (rand < 0.12 && multiballCount < 2) {
                        this.bricks[c][r].isMultiball = true;
                        multiballCount++;
                    }
                }

                // Randomize direction on reset
                this.bricks[c][r].dx = (Math.random() < 0.5 ? -1 : 1) * BRICK_MOVEMENT_SPEED;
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
                    } else if (b.isMultiball) {
                        color = '#00FFFF'; // Cyan
                        
                        // Pulse effect for multiball
                        const time = Date.now() / 15;
                        const glow = Math.abs(Math.cos(time)) * 10 + 5;

                        ctx.shadowBlur = glow;
                        ctx.shadowColor = '#00FFFF';
                    } else {
                        const hue = (r * 40) % 360;
                        color = `hsl(${hue}, 70%, 50%)`;
                    }

                    ctx.beginPath();
                    ctx.rect(b.x, b.y, this.brickWidth, BRICK_HEIGHT);

                    // Glow effect for non-bomb/multiball (bomb/multiball sets its own shadow above)
                    if (!b.isBomb && !b.isMultiball) {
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
                    } else if (b.isMultiball) {
                        ctx.fillStyle = 'rgba(0,0,0,0.5)';
                        ctx.font = '16px Arial';
                        ctx.textAlign = 'center';
                        ctx.textBaseline = 'middle';
                        ctx.fillText('⚇', b.x + this.brickWidth / 2, b.y + BRICK_HEIGHT / 2);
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
        for (let c = 0; c < BRICK_COLUMN_COUNT; c++) {
            for (let r = 0; r < BRICK_ROW_COUNT; r++) {
                const b = this.bricks[c][r];
                if (b.status === 1) {
                    if (ball.x > b.x && ball.x < b.x + this.brickWidth && ball.y > b.y && ball.y < b.y + BRICK_HEIGHT) {
                        ball.dy = -ball.dy;
                        this.destroyBrick(c, r);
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
            this.eventEmitter.emit('allClear');
        }
    }

    destroyBrick(c, r) {
        const b = this.bricks[c][r];
        if (b.status === 0) return;
        
        b.status = 0;
        
        let color;
        if (b.isBonus) {
            color = '#FFD700';
        } else if (b.isMultiball) {
            color = '#00FFFF';
        } else {
            const hue = (r * 40) % 360;
            color = `hsl(${hue}, 70%, 50%)`;
        }

        const hitInfo = {
            x: b.x + this.brickWidth / 2,
            y: b.y + BRICK_HEIGHT / 2,
            color: color,
            isBonus: b.isBonus,
            bonusType: b.bonusType,
            isBomb: b.isBomb,
            isMultiball: b.isMultiball
        };

        this.eventEmitter.emit('brickHit', hitInfo);

        if (b.isBomb) {
            this.triggerExplosion(c, r);
        }
    }

    updateBrickPositions() {
        // Count active bricks
        let activeBricks = [];
        for (let c = 0; c < BRICK_COLUMN_COUNT; c++) {
            for (let r = 0; r < BRICK_ROW_COUNT; r++) {
                const b = this.bricks[c][r];
                if (b.status === 1) {
                    activeBricks.push(b);
                }
            }
        }

        // If 4 or fewer, move them
        if (activeBricks.length <= 4 && activeBricks.length > 0) {
            for (let i = 0; i < activeBricks.length; i++) {
                const b = activeBricks[i];
                b.x += b.dx;

                // Wall collisions
                if (b.x <= 0) {
                    b.x = 0;
                    b.dx = -b.dx; // bounce right
                } else if (b.x + this.brickWidth >= this.canvas.width) {
                    b.x = this.canvas.width - this.brickWidth;
                    b.dx = -b.dx; // bounce left
                }

                // Brick collisions (check against other active bricks)
                for (let j = 0; j < activeBricks.length; j++) {
                    if (i === j) continue; // Don't check self
                    const other = activeBricks[j];

                    if (b.y < other.y + BRICK_HEIGHT && b.y + BRICK_HEIGHT > other.y) {
                        // Y overlaps, check X
                        if (b.x < other.x + this.brickWidth && b.x + this.brickWidth > other.x) {
                            // Collision!
                            if (b.dx > 0) { // moving right, hit left side of other??
                                if (b.x < other.x) {
                                    b.x = other.x - this.brickWidth - 1;
                                } else {
                                    b.x = other.x + this.brickWidth + 1;
                                }
                                b.dx = -b.dx;
                                other.dx = -other.dx; // bounce other too for fun physics energy transfer?
                            } else {
                                if (b.x < other.x) {
                                    b.x = other.x - this.brickWidth - 1;
                                } else {
                                    b.x = other.x + this.brickWidth + 1;
                                }
                                b.dx = -b.dx;
                                other.dx = -other.dx;
                            }
                        }
                    }
                }
            }
        }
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
        // 3x3 Grid
        for (let c = centerC - 1; c <= centerC + 1; c++) {
            for (let r = centerR - 1; r <= centerR + 1; r++) {
                if (c >= 0 && c < BRICK_COLUMN_COUNT && r >= 0 && r < BRICK_ROW_COUNT) {
                    // If it's active and NOT the center one
                    if (c === centerC && r === centerR) continue;

                    const b = this.bricks[c][r];
                    if (b.status === 1) {
                        this.destroyBrick(c, r);
                    }
                }
            }
        }
    }
}