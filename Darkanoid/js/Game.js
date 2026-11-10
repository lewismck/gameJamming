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
import { Background } from './render/Background.js';
import { Fx } from './render/Fx.js';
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
        this.bombChromaMs = 0;
        this.stageClearedThisTick = false;

        this.particles = [];
        this.floatingTexts = [];

        // Architecture Setup
        this.eventEmitter = new EventEmitter();
        this.gameState = new GameState();
        this.highScores = new HighScoreStore();
        this.attractAI = new AttractAI();
        this.background = new Background(this.view);
        this.fx = new Fx();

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

            const { x, y, width, height, color, isBomb, isBonus, bonusType, isMultiball } = hitInfo;
            const scale = this.fx.qualityScale;
            const shardCount = Math.max(4, Math.round(8 * scale));

            this.fx.spawnBrickFlash(x, y, width || this.bricks.brickWidth || 44, height || 20, color);

            for (let i = 0; i < shardCount; i++) {
                this.particles.push(new Particle(x, y, color));
            }
            if (isBomb) {
                const bombShards = Math.max(8, Math.round(16 * scale));
                for (let i = 0; i < bombShards; i++) {
                    this.particles.push(new Particle(x, y, '#ffd2d2'));
                }
                this.fx.spawnShockwave(x, y, '#ff334b', 72);
                if (isPlaying) {
                    this.fx.triggerShake(4.5);
                    this.triggerBombChroma();
                }
            }

            if (isBonus && isPlaying) {
                if (bonusType === 'POINTS') {
                    this.gameState.addScore(50);
                    this.floatingTexts.push(new FloatingText(x, y, '+50', '#ffd866'));
                } else if (bonusType === 'LIFE') {
                    this.gameState.addLife();
                    this.floatingTexts.push(new FloatingText(x, y, '+1UP', '#7dffcf'));
                }
                this.triggerRainbowFlash(bonusType === 'LIFE' ? '#7dffcf' : '#ffd866');
            }

            if (isMultiball && this.bricks.countActiveBricks() > 0) {
                this.triggerMultiball(x, y);
                this.fx.spawnShockwave(x, y, '#00e5ff', 64);
                if (isPlaying) {
                    this.floatingTexts.push(new FloatingText(x, y, 'MULTIBALL', '#00e5ff'));
                    this.triggerRainbowFlash('#00e5ff');
                    this.flashCabinetHeader();
                }
            }
        });

        this.eventEmitter.on('allClear', () => {
            this.stageClearedThisTick = true;
            if (this.gameState.gameState === 'PLAYING') {
                this.gameState.levelUp();
                const stageStr = String(this.gameState.level).padStart(2, '0');
                this.fx.showBanner(`STAGE ${stageStr}`, '#00e5ff', 65);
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
        this.fx.reset();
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
        this.fx.reset();
        this.particles = [];
        this.floatingTexts = [];

        this.bricks.reset();
        this.paddle.reset();
        this.resetBall();

        this.gameState.setGameState('PLAYING');
        this.fx.showBanner('STAGE 01', '#7dffcf', 50);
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

    _getAdvanceInterval() {
        if (this.gameState.difficulty === 'normal' && this.gameState.level > 1) {
            return ADVANCE_INTERVAL_NORMAL;
        }
        if (this.gameState.difficulty === 'fast') {
            return ADVANCE_INTERVAL_FAST;
        }
        if (this.gameState.difficulty === 'hardcore') {
            return ADVANCE_INTERVAL_HARDCORE;
        }
        return 0;
    }

    _getDangerRatio() {
        const lowestY = this.bricks.getLowestY();
        const paddleY = this.paddle.getY();
        const thresholdStart = paddleY * 0.45;
        if (lowestY <= thresholdStart) return 0;
        return Math.max(0, Math.min(1, (lowestY - thresholdStart) / Math.max(1, paddleY - thresholdStart)));
    }

    update(stepMs = FIXED_STEP_MS) {
        const state = this.gameState.gameState;
        const isPlaying = state === 'PLAYING';
        const isDemo = this.isDemoState();

        if (!isPlaying && !isDemo) return;

        if (isDemo) {
            this.input.paddleDeltaX = 0;
            this.input.pointerX = null;
            this.attractAI.update(this.paddle, this.balls, this.width, () => this.launchBalls());
        } else {
            this.paddle.update(this.input);
        }

        this.paddle.updatePersonality(this.balls, this.gameState.combo);
        this.background.setQuality(this.fx.qualityScale, this.fx.reducedMotion);
        this.background.update(this._getDangerRatio());
        this.fx.update();

        this.stageClearedThisTick = false;

        for (let i = this.balls.length - 1; i >= 0; i--) {
            const ball = this.balls[i];
            if (!ball) continue;

            ball.update(this.paddle, isDemo ? { keys: {} } : this.input);

            if (ball.onPaddle) continue;

            this.bricks.checkCollision(ball);
            if (this.stageClearedThisTick) {
                break;
            }

            const result = resolvePaddleBallCollision(ball, this.paddle, this.height);
            if (result === 'paddle') {
                this.paddle.triggerHit();
                for (let s = 0; s < 3; s++) {
                    this.particles.push(new Particle(ball.x, this.paddle.getY(), '#00e5ff'));
                }
                if (isPlaying) this.gameState.resetCombo();
            } else if (result === 'lost') {
                this.balls.splice(i, 1);

                if (this.balls.length === 0) {
                    if (isDemo) {
                        this.resetBall();
                    } else {
                        this.paddle.triggerWince();
                        this.fx.triggerShake(5.5);
                        this.fx.triggerStaticBurst(18);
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
            const interval = this._getAdvanceInterval();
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

        if (this.bombChromaMs > 0) {
            this.bombChromaMs = Math.max(0, this.bombChromaMs - stepMs);
            if (this.bombChromaMs === 0 && this.canvas) {
                this.canvas.classList.remove('bomb-chroma');
            }
        }
    }

    triggerBombChroma() {
        this.bombChromaMs = 280;
        if (this.canvas) {
            this.canvas.classList.add('bomb-chroma');
        }
    }

    triggerRainbowFlash(pulseColor = '#00e5ff') {
        this.rainbowFlashMs = 800;
        const glassOverlay = document.querySelector('.glass-overlay, #screen');
        if (glassOverlay) {
            glassOverlay.style.setProperty('--pulse-color', pulseColor);
            glassOverlay.classList.add('rainbow-border-active');
        }
    }

    draw() {
        if (!this.ctx) return;

        if (typeof performance !== 'undefined') {
            this.fx.recordFrameTime(performance.now());
        }

        const state = this.gameState.gameState;
        const isPlaying = state === 'PLAYING';
        const isDemo = this.isDemoState();
        const dangerRatio = this._getDangerRatio();

        let advanceWarningRatio = 0;
        if (isPlaying) {
            const interval = this._getAdvanceInterval();
            if (interval > 0 && interval - this.advanceElapsedMs <= 1200) {
                advanceWarningRatio = 1 - (interval - this.advanceElapsedMs) / 1200;
            }
        }

        this.ctx.clearRect(0, 0, this.width, this.height);

        const shake = this.fx.getShakeOffset();
        this.ctx.save();
        if (shake.x !== 0 || shake.y !== 0) {
            this.ctx.translate(shake.x, shake.y);
        }

        this.background.draw(this.ctx, dangerRatio);

        if (isDemo) {
            this.ctx.globalAlpha = 0.42;
        }

        this.bricks.draw(this.ctx, advanceWarningRatio);
        this.fx.draw(this.ctx, this.width, this.height);
        this.particles.forEach(p => p.draw(this.ctx));
        this.floatingTexts.forEach(ft => ft.draw(this.ctx));

        const maxTrail = this.fx.qualityScale < 1 ? 3 : 6;
        this.balls.forEach(ball => {
            if (isPlaying) {
                ball.drawTrajectory(this.ctx, this.bricks);
            }
            ball.draw(this.ctx, this.gameState.combo, maxTrail);
        });

        this.paddle.draw(this.ctx);
        this.ctx.restore();

        this.screenManager.updateMobileControlsUI(
            isPlaying && this.balls.length > 0 && this.balls[0].onPaddle
        );
    }
}
