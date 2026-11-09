import { Input } from './Input.js';
import { Paddle } from './Paddle.js';
import { Ball } from './Ball.js';
import { Bricks } from './Bricks.js';
import { Particle } from './Particle.js';
import { FloatingText } from './FloatingText.js';
import {
    PADDLE_WIDTH,
    BALL_RADIUS,
    ADVANCE_INTERVAL_NORMAL,
    ADVANCE_INTERVAL_FAST,
    ADVANCE_INTERVAL_HARDCORE,
    FIXED_STEP_MS
} from './Config.js';
import { EventEmitter } from './EventEmitter.js';
import { GameState } from './GameState.js';
import { UIManager } from './UIManager.js';
import { Hud } from './ui/Hud.js';
import { ControlDeck } from './ui/ControlDeck.js';
import { View } from './View.js';
import { Loop } from './Loop.js';

export function resolvePaddleBallCollision(ball, paddle, viewHeight) {
    const py = paddle.getY();
    const prevY = ball.y - ball.dy;

    // Swept check: ball moving downward and crossing or overlapping the top surface of the raised paddle
    if (
        ball.dy > 0 &&
        prevY + BALL_RADIUS <= py + paddle.height + Math.abs(ball.dy) &&
        ball.y + BALL_RADIUS >= py &&
        ball.y - BALL_RADIUS <= py + paddle.height &&
        ball.x >= paddle.x &&
        ball.x <= paddle.x + paddle.width
    ) {
        let hitPoint = ball.x - (paddle.x + paddle.width / 2);
        hitPoint = hitPoint / (paddle.width / 2);

        let newDx = hitPoint * 6;
        newDx += (paddle.dx || 0) * 0.25;
        let newDy = -Math.abs(ball.dy);

        const currentSpeed = Math.sqrt(newDx * newDx + newDy * newDy) || 1;
        const targetSpeed = ball.speed || (Math.sqrt(4 * 4 + 4 * 4) * (ball.launchSpeedMultiplier || 1));

        ball.dx = (newDx / currentSpeed) * targetSpeed;
        ball.dy = (newDy / currentSpeed) * targetSpeed;

        const minVy = targetSpeed * 0.25;
        if (Math.abs(ball.dy) < minVy) {
            ball.dy = -minVy;
            const signDx = ball.dx >= 0 ? 1 : -1;
            ball.dx = signDx * Math.sqrt(Math.max(0, targetSpeed * targetSpeed - minVy * minVy));
        }

        ball.y = py - BALL_RADIUS - 1;
        return 'paddle';
    }

    // Missed ball only counts as lost once it passes the bottom of the screen
    if (ball.y - BALL_RADIUS > viewHeight) {
        return 'lost';
    }

    return 'none';
}

export class Game {
    constructor() {
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
        this.view = new View(this.canvas, this.ctx);

        this.width = this.view.width;
        this.height = this.view.height;

        this.advanceElapsedMs = 0;
        this.rainbowFlashMs = 0;

        this.particles = [];
        this.floatingTexts = [];

        // Architecture Setup
        this.eventEmitter = new EventEmitter();
        this.gameState = new GameState();

        this.input = new Input(this.view);
        this.hud = new Hud(this.gameState);
        this.controlDeck = new ControlDeck(this.input, () => this.launchBalls());

        this.uiManager = new UIManager(
            this.gameState,
            this.input,
            (level) => this.setDifficulty(level),
            () => this.startGame(),
            this.controlDeck
        );

        // Components operate in logical view coordinates
        this.paddle = new Paddle(this.view);
        this.balls = [new Ball(this.view)];
        this.bricks = new Bricks(this.view, this.eventEmitter);
        this.currentSpeedMultiplier = 1.0;

        this.loop = new Loop(
            (stepMs) => this.update(stepMs),
            () => this.draw()
        );

        this._setupEvents();
        this._setupGameListeners();

        // Initial Resize
        this.resize();
    }

    launchBalls() {
        this.balls.forEach(ball => {
            if (ball.onPaddle) ball.onPaddle = false;
        });
    }

    _setupEvents() {
        this.input.onSwipeUp = () => this.launchBalls();
        this.input.onLaunch = () => this.launchBalls();
    }

    _setupGameListeners() {
        this.eventEmitter.on('brickHit', (hitInfo) => {
            this.gameState.handleBrickHit(1);

            const { x, y, color, isBomb, isBonus, bonusType, isMultiball } = hitInfo;
            for (let i = 0; i < 8; i++) {
                this.particles.push(new Particle(x, y, color));
            }
            if (isBomb) {
                for (let i = 0; i < 16; i++) {
                    this.particles.push(new Particle(x, y, '#ffd2d2ff'));
                }
            }

            if (isBonus) {
                if (bonusType === 'POINTS') {
                    this.gameState.addScore(50);
                    this.floatingTexts.push(new FloatingText(x, y, '+50', '#FFD700'));
                } else if (bonusType === 'LIFE') {
                    this.gameState.addLife();
                    this.floatingTexts.push(new FloatingText(x, y, '+', '#00FF00'));
                }
                this.triggerRainbowFlash();
            }

            if (isMultiball) {
                this.triggerMultiball(x, y);
                this.floatingTexts.push(new FloatingText(x, y, 'MULTIBALL', '#00FFFF'));
                this.triggerRainbowFlash();
                this.flashCabinetHeader();
            }
        });

        this.eventEmitter.on('allClear', () => {
            this.gameState.levelUp();
            this.bricks.reset();
            this.resetBall();
            this.advanceElapsedMs = 0;
        });
    }

    triggerMultiball(x, y) {
        const angles = [
            Math.PI * 0.25,
            Math.PI * 0.75,
            -Math.PI * 0.1,
            -Math.PI * 0.9
        ];

        for (let i = 0; i < 2; i++) {
            const newBall = new Ball(this.view);
            newBall.setSpeedMultiplier(this.currentSpeedMultiplier);
            newBall.x = x;
            newBall.y = y;
            newBall.onPaddle = false;

            const angle = angles[Math.floor(Math.random() * angles.length)];
            newBall.launchAngle = angle;
            newBall.speed = Math.sqrt(4 * 4 + 4 * 4) * this.currentSpeedMultiplier;
            newBall.dx = newBall.speed * Math.cos(angle);
            newBall.dy = newBall.speed * Math.sin(angle);

            this.balls.push(newBall);
        }
    }

    flashCabinetHeader() {
        const headerH1 = document.querySelector('#cabinet-header h1, #marquee h1');
        if (headerH1) {
            headerH1.classList.add('blink-btn');
            setTimeout(() => {
                headerH1.classList.remove('blink-btn');
            }, 3000);
        }
    }

    setDifficulty(level) {
        this.gameState.setDifficulty(level);

        let speedMult = 1.0;
        let paddleW = PADDLE_WIDTH;

        if (level === 'fast') {
            speedMult = 1.4;
        } else if (level === 'hardcore') {
            speedMult = 1.4;
            paddleW = PADDLE_WIDTH * 0.7;
        }

        this.currentSpeedMultiplier = speedMult;
        this.balls.forEach(ball => {
            ball.setSpeedMultiplier(speedMult);
            ball.reset();
        });

        this.paddle.setWidth(paddleW);
        this.paddle.reset();

        this.balls.forEach(ball => {
            if (ball.onPaddle) {
                ball.x = this.paddle.x + this.paddle.width / 2;
                ball.y = this.paddle.getY() - ball.radius;
            }
        });
    }

    startGame() {
        this.gameState.reset();
        this.gameState.setGameState('PLAYING');
        this.advanceElapsedMs = 0;

        this.bricks.reset();
        this.paddle.reset();
        this.resetBall();

        this.loop.resetAccumulator();
        this.loop.start();
    }

    gameOver() {
        this.gameState.setGameState('GAMEOVER');
        this.loop.stop();
    }

    resetBall() {
        this.balls = [new Ball(this.view)];
        this.balls[0].setSpeedMultiplier(this.currentSpeedMultiplier);
        this.balls[0].reset();
        this.paddle.reset();
        this.balls[0].x = this.paddle.x + this.paddle.width / 2;
        this.balls[0].y = this.paddle.getY() - this.balls[0].radius;
    }

    resize() {
        const container = document.getElementById('screen') || document.getElementById('game-container');
        if (!container) return;

        this.view.resize(container);
        this.width = this.view.width;
        this.height = this.view.height;

        this.bricks.resize();

        // Keep paddle safe
        if (this.paddle.x > this.width - this.paddle.width) {
            this.paddle.x = Math.max(0, this.width - this.paddle.width);
        }

        // If ball on paddle, sync
        this.balls.forEach(ball => {
            if (ball.onPaddle) {
                ball.x = this.paddle.x + this.paddle.width / 2;
                ball.y = this.paddle.getY() - ball.radius;
            }
        });
    }

    update(stepMs = FIXED_STEP_MS) {
        if (this.gameState.gameState !== 'PLAYING') return;

        this.paddle.update(this.input);

        for (let i = this.balls.length - 1; i >= 0; i--) {
            const ball = this.balls[i];
            ball.update(this.paddle, this.input);

            if (ball.onPaddle) continue;

            // Bricks Collision
            this.bricks.checkCollision(ball);

            // Raised Paddle & Floor Collision
            const result = resolvePaddleBallCollision(ball, this.paddle, this.height);
            if (result === 'paddle') {
                this.gameState.resetCombo();
            } else if (result === 'lost') {
                this.balls.splice(i, 1);

                if (this.balls.length === 0) {
                    this.gameState.loseLife();
                    if (this.canvas) {
                        this.canvas.classList.add('damage-flash');
                        setTimeout(() => {
                            if (this.canvas) this.canvas.classList.remove('damage-flash');
                        }, 500);
                    }

                    if (this.gameState.lives > 0) {
                        this.resetBall();
                        this.gameState.resetCombo();
                    } else {
                        this.loop.stop();
                    }
                }
            }
        }

        this.bricks.updateBrickPositions();

        // Advance Mechanism (tick/ms based so pausing doesn't advance bricks)
        let interval = 0;
        if (this.gameState.difficulty === 'normal' && this.gameState.level > 1) {
            interval = ADVANCE_INTERVAL_NORMAL;
        } else if (this.gameState.difficulty === 'fast') {
            interval = ADVANCE_INTERVAL_FAST;
        } else if (this.gameState.difficulty === 'hardcore') {
            interval = ADVANCE_INTERVAL_HARDCORE;
        }

        if (interval > 0) {
            this.advanceElapsedMs += stepMs;
            if (this.advanceElapsedMs >= interval) {
                this.bricks.shiftDown();
                this.advanceElapsedMs -= interval;
            }
        }

        // Update Particles (backwards iteration to avoid skipping elements on splice)
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.update();
            if (p.life <= 0) {
                this.particles.splice(i, 1);
            }
        }

        // Update Floating Texts (backwards iteration)
        for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
            const ft = this.floatingTexts[i];
            ft.update();
            if (ft.life <= 0) {
                this.floatingTexts.splice(i, 1);
            }
        }

        // Check if blocks reached player
        if (this.bricks.getLowestY() >= this.paddle.getY()) {
            this.gameOver();
        }

        // Deterministic rainbow border flash timer
        if (this.rainbowFlashMs > 0) {
            this.rainbowFlashMs = Math.max(0, this.rainbowFlashMs - stepMs);
            if (this.rainbowFlashMs === 0) {
                const el = document.querySelector('.glass-overlay, #screen');
                if (el) el.classList.remove('rainbow-border-active');
            }
        }
    }

    triggerRainbowFlash() {
        this.rainbowFlashMs = 800;
        const glassOverlay = document.querySelector('.glass-overlay, #screen');
        if (glassOverlay) glassOverlay.classList.add('rainbow-border-active');
    }

    draw() {
        if (this.gameState.gameState !== 'PLAYING') return;
        if (!this.ctx) return;

        this.ctx.clearRect(0, 0, this.width, this.height);

        this.bricks.draw(this.ctx);
        this.particles.forEach(p => p.draw(this.ctx));
        this.floatingTexts.forEach(ft => ft.draw(this.ctx));

        this.balls.forEach(ball => {
            ball.drawTrajectory(this.ctx, this.bricks);
            ball.draw(this.ctx);
        });

        this.paddle.draw(this.ctx);

        this.uiManager.updateMobileControlsUI(this.balls.length > 0 && this.balls[0].onPaddle);
    }
}
