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
import { HighScoreStore } from './HighScores.js';
import { AttractAI } from './AttractAI.js';
import { ScreenManager } from './ui/ScreenManager.js';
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
        this.highScores = new HighScoreStore();
        this.attractAI = new AttractAI();

        this.input = new Input(this.view);
        this.hud = new Hud(this.gameState);
        this.controlDeck = new ControlDeck(this.input, () => this.launchBalls());

        this.paddle = new Paddle(this.view);
        this.balls = [new Ball(this.view)];
        this.bricks = new Bricks(this.view, this.eventEmitter);
        this.currentSpeedMultiplier = 1.0;

        this.loop = new Loop(
            (stepMs) => this.update(stepMs),
            () => this.draw()
        );

        this.screenManager = new ScreenManager({
            gameState: this.gameState,
            highScores: this.highScores,
            controlDeck: this.controlDeck,
            onSelectDifficulty: (level) => this.setDifficulty(level),
            onStartGame: (level) => {
                if (level) this.setDifficulty(level);
                this.startGame();
            },
            onResumeGame: () => this.resumeGame(),
            onReturnToAttract: () => this.startAttractMode()
        });

        this._setupEvents();
        this._setupGameListeners();

        // Initial Resize and launch attract demo
        this.resize();
        this.startAttractMode();
    }

    isDemoState() {
        const s = this.gameState.gameState;
        return s === 'ATTRACT' || s === 'SELECT' || s === 'HISCORES';
    }

    launchBalls() {
        this.balls.forEach(ball => {
            if (ball.onPaddle) ball.onPaddle = false;
        });
    }

    _setupEvents() {
        this.input.onSwipeUp = () => {
            if (this.gameState.gameState === 'PLAYING') this.launchBalls();
        };
        this.input.onLaunch = () => {
            if (this.gameState.gameState === 'PLAYING') this.launchBalls();
        };
    }

    _setupGameListeners() {
        this.eventEmitter.on('brickHit', (hitInfo) => {
            const isPlaying = this.gameState.gameState === 'PLAYING';
            if (isPlaying) {
                this.gameState.handleBrickHit(1);
            }

            const { x, y, color, isBomb, isBonus, bonusType, isMultiball } = hitInfo;
            for (let i = 0; i < 8; i++) {
                this.particles.push(new Particle(x, y, color));
            }
            if (isBomb) {
                for (let i = 0; i < 16; i++) {
                    this.particles.push(new Particle(x, y, '#ffd2d2ff'));
                }
            }

            if (isBonus && isPlaying) {
                if (bonusType === 'POINTS') {
                    this.gameState.addScore(50);
                    this.floatingTexts.push(new FloatingText(x, y, '+50', '#FFD700'));
                } else if (bonusType === 'LIFE') {
                    this.gameState.addLife();
                    this.floatingTexts.push(new FloatingText(x, y, '+1UP', '#00FF00'));
                }
                this.triggerRainbowFlash();
            }

            if (isMultiball) {
                this.triggerMultiball(x, y);
                if (isPlaying) {
                    this.floatingTexts.push(new FloatingText(x, y, 'MULTIBALL', '#00FFFF'));
                    this.triggerRainbowFlash();
                    this.flashCabinetHeader();
                }
            }
        });

        this.eventEmitter.on('allClear', () => {
            if (this.gameState.gameState === 'PLAYING') {
                this.gameState.levelUp();
            }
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
        const headerH1 = document.querySelector('#marquee h1, #cabinet-header h1');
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

    startAttractMode() {
        const currentDiff = this.gameState.difficulty;
        this.gameState.reset();
        this.gameState.difficulty = currentDiff;
        this.attractAI.reset();
        this.particles = [];
        this.floatingTexts = [];
        this.bricks.reset();
        this.paddle.reset();
        this.resetBall();
        this.gameState.setGameState('ATTRACT');
        this.loop.resetAccumulator();
        this.loop.start();
    }

    startGame() {
        const currentDiff = this.gameState.difficulty;
        this.gameState.reset();
        this.setDifficulty(currentDiff);
        this.advanceElapsedMs = 0;
        this.particles = [];
        this.floatingTexts = [];

        this.bricks.reset();
        this.paddle.reset();
        this.resetBall();

        this.gameState.setGameState('PLAYING');
        this.loop.resetAccumulator();
        this.loop.start();
    }

    resumeGame() {
        if (this.gameState.gameState !== 'PAUSED') return;
        this.gameState.setGameState('PLAYING');
        this.loop.resetAccumulator();
        this.loop.start();
    }

    gameOver() {
        this.gameState.setGameState('GAMEOVER');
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

        if (this.paddle.x > this.width - this.paddle.width) {
            this.paddle.x = Math.max(0, this.width - this.paddle.width);
        }

        this.balls.forEach(ball => {
            if (ball.onPaddle) {
                ball.x = this.paddle.x + this.paddle.width / 2;
                ball.y = this.paddle.getY() - ball.radius;
            }
        });
    }

    update(stepMs = FIXED_STEP_MS) {
        const state = this.gameState.gameState;
        const isPlaying = state === 'PLAYING';
        const isDemo = this.isDemoState();

        if (!isPlaying && !isDemo) return;

        if (isDemo) {
            // Clear any user drag deltas accrued while on menus
            this.input.paddleDeltaX = 0;
            this.input.pointerX = null;
            this.attractAI.update(this.paddle, this.balls, this.width, () => this.launchBalls());
        } else {
            this.paddle.update(this.input);
        }

        for (let i = this.balls.length - 1; i >= 0; i--) {
            const ball = this.balls[i];
            ball.update(this.paddle, isDemo ? { keys: {} } : this.input);

            if (ball.onPaddle) continue;

            this.bricks.checkCollision(ball);

            const result = resolvePaddleBallCollision(ball, this.paddle, this.height);
            if (result === 'paddle') {
                if (isPlaying) this.gameState.resetCombo();
            } else if (result === 'lost') {
                this.balls.splice(i, 1);

                if (this.balls.length === 0) {
                    if (isDemo) {
                        this.resetBall();
                    } else {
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
                        }
                    }
                }
            }
        }

        this.bricks.updateBrickPositions();

        if (isPlaying) {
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
        }

        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.update();
            if (p.life <= 0) {
                this.particles.splice(i, 1);
            }
        }

        for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
            const ft = this.floatingTexts[i];
            ft.update();
            if (ft.life <= 0) {
                this.floatingTexts.splice(i, 1);
            }
        }

        if (isPlaying && this.bricks.getLowestY() >= this.paddle.getY()) {
            this.gameOver();
        }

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
        if (!this.ctx) return;

        const state = this.gameState.gameState;
        const isPlaying = state === 'PLAYING';
        const isDemo = this.isDemoState();

        this.ctx.clearRect(0, 0, this.width, this.height);

        this.ctx.save();
        if (isDemo) {
            this.ctx.globalAlpha = 0.42;
        }

        this.bricks.draw(this.ctx);
        this.particles.forEach(p => p.draw(this.ctx));
        this.floatingTexts.forEach(ft => ft.draw(this.ctx));

        this.balls.forEach(ball => {
            if (isPlaying) {
                ball.drawTrajectory(this.ctx, this.bricks);
            }
            ball.draw(this.ctx);
        });

        this.paddle.draw(this.ctx);
        this.ctx.restore();

        this.screenManager.updateMobileControlsUI(
            isPlaying && this.balls.length > 0 && this.balls[0].onPaddle
        );
    }
}
