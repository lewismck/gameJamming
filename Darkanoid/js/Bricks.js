import {
    BRICK_ROW_COUNT,
    BRICK_COLUMN_COUNT,
    BRICK_PADDING,
    BRICK_OFFSET_TOP,
    BRICK_HEIGHT,
    ALL_BRICKS_PADDING,
    BRICK_MOVEMENT_SPEED
} from './Config.js';
import { getBrickPalette } from './render/palette.js';
import { SpriteCache } from './render/SpriteCache.js';

export class Bricks {
    constructor(canvas, eventEmitter) {
        this.canvas = canvas;
        this.eventEmitter = eventEmitter;
        this.bricks = [];
        this.brickWidth = 0;
        this.offsetLeft = 0;
        this.yOffset = 0;
        this.tick = 0;
        this.spriteCache = new SpriteCache();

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
                    dx: (Math.random() < 0.5 ? -1 : 1) * BRICK_MOVEMENT_SPEED,
                    flickerSeed: (c * 13 + r * 7) % 29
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
                        if (Math.abs(c - centerC) + Math.abs(r - centerR) <= 2) {
                            isActive = true;
                        }
                        break;
                    case 'PYRAMID':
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
                        if (
                            r === 0 ||
                            r === BRICK_ROW_COUNT - 1 ||
                            c === 0 ||
                            c === BRICK_COLUMN_COUNT - 1 ||
                            (c === centerC && r === centerR)
                        ) {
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

                if (isActive) {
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

                this.bricks[c][r].dx = (Math.random() < 0.5 ? -1 : 1) * BRICK_MOVEMENT_SPEED;
            }
        }

        this.resize();
    }

    resize() {
        const totalPaddingBetween = (BRICK_COLUMN_COUNT - 1) * BRICK_PADDING;
        const availableWidth = this.canvas.width - (2 * ALL_BRICKS_PADDING) - totalPaddingBetween;
        this.brickWidth = Math.floor(availableWidth / BRICK_COLUMN_COUNT);

        const totalRowWidth = (BRICK_COLUMN_COUNT * this.brickWidth) + totalPaddingBetween;
        this.offsetLeft = (this.canvas.width - totalRowWidth) / 2;

        const dpr = (this.canvas && this.canvas.dpr) || 1;
        this.spriteCache.ensureConfig(this.brickWidth, BRICK_HEIGHT, dpr);

        for (let c = 0; c < BRICK_COLUMN_COUNT; c++) {
            for (let r = 0; r < BRICK_ROW_COUNT; r++) {
                const brickX = c * (this.brickWidth + BRICK_PADDING) + this.offsetLeft;
                const brickY = r * (BRICK_HEIGHT + BRICK_PADDING) + BRICK_OFFSET_TOP + this.yOffset;
                this.bricks[c][r].x = brickX;
                this.bricks[c][r].y = brickY;
            }
        }
    }

    countActiveBricks() {
        let count = 0;
        for (let c = 0; c < BRICK_COLUMN_COUNT; c++) {
            for (let r = 0; r < BRICK_ROW_COUNT; r++) {
                if (this.bricks[c][r].status === 1) count++;
            }
        }
        return count;
    }

    draw(ctx, advanceWarningRatio = 0) {
        if (!ctx) return;
        this.tick++;

        const activeCount = this.countActiveBricks();
        const isRoaming = activeCount > 0 && activeCount <= 4;
        const shudderX = advanceWarningRatio > 0
            ? Math.sin(this.tick * 1.4) * 1.5 * advanceWarningRatio
            : 0;

        for (let c = 0; c < BRICK_COLUMN_COUNT; c++) {
            for (let r = 0; r < BRICK_ROW_COUNT; r++) {
                const b = this.bricks[c][r];
                if (b.status !== 1) continue;

                const pal = getBrickPalette(r, b);
                const key = b.isBomb
                    ? 'bomb'
                    : b.isBonus
                        ? `bonus_${b.bonusType}`
                        : b.isMultiball
                            ? 'multiball'
                            : `row_${r}`;

                const wobbleY = isRoaming ? Math.sin(this.tick * 0.25 + c) * 1.2 : 0;
                const drawX = Math.round(b.x + shudderX);
                const drawY = Math.round(b.y + wobbleY);

                ctx.save();

                // Occasional subtle dying-phosphor dim on a brick
                if (((this.tick + b.flickerSeed * 19) % 240) === 0) {
                    ctx.globalAlpha = 0.72;
                }

                this.spriteCache.drawBrick(ctx, drawX, drawY, this.brickWidth, BRICK_HEIGHT, key, pal);

                const cx = Math.round(drawX + this.brickWidth / 2);
                const cy = Math.round(drawY + BRICK_HEIGHT / 2);

                if (b.isBomb) {
                    this._drawBombIcon(ctx, cx, cy);
                } else if (b.isBonus) {
                    if (b.bonusType === 'LIFE') {
                        this._drawHeartIcon(ctx, cx, cy);
                    } else {
                        this._drawCoinIcon(ctx, cx, cy);
                    }
                } else if (b.isMultiball) {
                    this._drawMultiballIcon(ctx, cx, cy);
                }

                if (isRoaming) {
                    this._drawRoamingEyes(ctx, cx, cy, b.dx);
                }

                ctx.restore();
            }
        }

        // Advance warning telegraph scanline below lowest brick row
        if (advanceWarningRatio > 0 && activeCount > 0) {
            const lowestY = this.getLowestY() + 4;
            ctx.save();
            ctx.strokeStyle = `rgba(255, 51, 75, ${(0.35 + Math.abs(Math.sin(this.tick * 0.3)) * 0.55).toFixed(2)})`;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(ALL_BRICKS_PADDING, lowestY);
            ctx.lineTo(this.canvas.width - ALL_BRICKS_PADDING, lowestY);
            ctx.stroke();
            ctx.restore();
        }
    }

    _drawBombIcon(ctx, cx, cy) {
        // Pixel bomb body
        ctx.fillStyle = '#09080e';
        ctx.fillRect(cx - 4, cy - 3, 8, 7);
        ctx.fillRect(cx - 3, cy - 4, 6, 9);

        // Specular highlight on bomb shell
        ctx.fillStyle = '#ff8a98';
        ctx.fillRect(cx - 2, cy - 2, 2, 2);

        // Animated sparking fuse
        const spark = (this.tick % 8) < 4;
        ctx.fillStyle = spark ? '#ffffff' : '#ffb347';
        ctx.fillRect(cx + 2, cy - 6, 2, 2);
        if (spark) {
            ctx.fillStyle = '#ffd866';
            ctx.fillRect(cx + 4, cy - 7, 2, 2);
        }
    }

    _drawHeartIcon(ctx, cx, cy) {
        const pulse = (this.tick % 24) < 12 ? 0 : -1;
        const y = cy + pulse;
        ctx.fillStyle = '#07261c';
        ctx.fillRect(cx - 5, y - 4, 10, 8);

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cx - 4, y - 3, 3, 3);
        ctx.fillRect(cx + 1, y - 3, 3, 3);
        ctx.fillRect(cx - 4, y, 8, 2);
        ctx.fillRect(cx - 2, y + 2, 4, 2);
        ctx.fillRect(cx - 1, y + 4, 2, 1);
    }

    _drawCoinIcon(ctx, cx, cy) {
        const phase = Math.floor(this.tick / 8) % 3;
        const halfW = phase === 0 ? 4 : phase === 1 ? 3 : 1;
        ctx.fillStyle = '#2b1e00';
        ctx.fillRect(cx - halfW - 1, cy - 5, (halfW + 1) * 2, 10);

        ctx.fillStyle = '#fff6cc';
        ctx.fillRect(cx - halfW, cy - 4, halfW * 2, 8);
        if (halfW >= 3) {
            ctx.fillStyle = '#b37d00';
            ctx.fillRect(cx - 1, cy - 2, 2, 4);
        }
    }

    _drawMultiballIcon(ctx, cx, cy) {
        ctx.fillStyle = '#00262e';
        ctx.fillRect(cx - 8, cy - 4, 16, 8);

        ctx.fillStyle = '#ffffff';
        // Three mini pixel orbs
        ctx.fillRect(cx - 6, cy - 1, 3, 3);
        ctx.fillRect(cx - 1, cy - 3, 3, 3);
        ctx.fillRect(cx + 4, cy - 1, 3, 3);
    }

    _drawRoamingEyes(ctx, cx, cy, dx) {
        const dir = dx >= 0 ? 1 : -1;
        // White sclera
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cx - 6, cy - 3, 4, 5);
        ctx.fillRect(cx + 2, cy - 3, 4, 5);

        // Glancing dark pupils
        ctx.fillStyle = '#07070a';
        ctx.fillRect(cx - 5 + dir, cy - 2, 2, 3);
        ctx.fillRect(cx + 3 + dir, cy - 2, 2, 3);
    }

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

        const pal = getBrickPalette(r, b);
        const color = pal.base;

        const hitInfo = {
            x: b.x + this.brickWidth / 2,
            y: b.y + BRICK_HEIGHT / 2,
            width: this.brickWidth,
            height: BRICK_HEIGHT,
            color,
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
        const activeBricks = [];
        for (let c = 0; c < BRICK_COLUMN_COUNT; c++) {
            for (let r = 0; r < BRICK_ROW_COUNT; r++) {
                const b = this.bricks[c][r];
                if (b.status === 1) {
                    activeBricks.push(b);
                }
            }
        }

        if (activeBricks.length <= 4 && activeBricks.length > 0) {
            for (let i = 0; i < activeBricks.length; i++) {
                const b = activeBricks[i];
                b.x += b.dx;

                if (b.x <= 0) {
                    b.x = 0;
                    b.dx = -b.dx;
                } else if (b.x + this.brickWidth >= this.canvas.width) {
                    b.x = this.canvas.width - this.brickWidth;
                    b.dx = -b.dx;
                }

                for (let j = 0; j < activeBricks.length; j++) {
                    if (i === j) continue;
                    const other = activeBricks[j];

                    if (b.y < other.y + BRICK_HEIGHT && b.y + BRICK_HEIGHT > other.y) {
                        if (b.x < other.x + this.brickWidth && b.x + this.brickWidth > other.x) {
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
        for (let c = centerC - 1; c <= centerC + 1; c++) {
            for (let r = centerR - 1; r <= centerR + 1; r++) {
                if (c >= 0 && c < BRICK_COLUMN_COUNT && r >= 0 && r < BRICK_ROW_COUNT) {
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
