import { Input } from './Input.js';
import { Paddle } from './Paddle.js';
import { Ball } from './Ball.js';
import { Bricks } from './Bricks.js';
import { Particle } from './Particle.js';
import { FloatingText } from './FloatingText.js';
import { PADDLE_WIDTH, CANVAS_MIN_WIDTH, BALL_RADIUS, ADVANCE_INTERVAL_NORMAL, ADVANCE_INTERVAL_FAST, ADVANCE_INTERVAL_HARDCORE } from './Config.js';
import { EventEmitter } from './EventEmitter.js';
import { GameState } from './GameState.js';
import { UIManager } from './UIManager.js';

export class Game {
    constructor() {
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');

        this.width = this.canvas.width;
        this.height = this.canvas.height;
        
        this.lastAdvanceTime = 0;
        this.rainbowFlashTimer = 0;
        
        this.particles = [];
        this.floatingTexts = [];

        // Architecture Setup
        this.eventEmitter = new EventEmitter();
        this.gameState = new GameState();
        
        this.input = new Input(this.canvas);
        
        this.uiManager = new UIManager(
            this.gameState, 
            this.input, 
            (level) => this.setDifficulty(level), 
            () => this.startGame(),
            () => { this.ball.onPaddle = false; }
        );

        // Components
        this.paddle = new Paddle(this.canvas);
        this.ball = new Ball(this.canvas);
        this.bricks = new Bricks(this.canvas, this.eventEmitter);

        this._setupEvents();
        this._setupGameListeners();

        // Initial Resize
        this.resize();
    }

    _setupEvents() {
        // Setup swipe/launch callbacks
        this.input.onSwipeUp = () => {
            if (this.ball.onPaddle) this.ball.onPaddle = false;
        };
        this.input.onLaunch = () => {
            if (this.ball.onPaddle) this.ball.onPaddle = false;
        };
    }

    _setupGameListeners() {
        this.eventEmitter.on('brickHit', (hitInfo) => {
            this.gameState.handleBrickHit(1);

            // Spawn Particles
            const { x, y, color, isBomb, isBonus, bonusType } = hitInfo;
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
        });

        this.eventEmitter.on('allClear', () => {
            this.gameState.levelUp();
            this.bricks.reset();
            this.ball.reset(); // Reset ball to paddle
            this.ball.onPaddle = true;
            this.lastAdvanceTime = Date.now(); // Reset timer for next level
        });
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

        this.ball.setSpeedMultiplier(speedMult);
        this.ball.reset(); // Apply speed

        this.paddle.setWidth(paddleW);
        this.paddle.reset(); // Recenter

        if (this.ball.onPaddle) {
            this.ball.x = this.paddle.x + this.paddle.width / 2;
        }
    }

    startGame() {
        this.gameState.reset();
        this.gameState.setGameState('PLAYING');
        this.lastAdvanceTime = Date.now();

        this.bricks.reset();
        this.paddle.reset();
        this.ball.reset();

        this.loop();
    }

    gameOver() {
        this.gameState.setGameState('GAMEOVER');
    }

    resetBall() {
        this.ball.reset();
        this.paddle.reset();
    }

    resize() {
        const container = document.getElementById('game-container');
        if (!container) return;

        const containerWidth = container.clientWidth;
        const containerHeight = container.clientHeight;

        this.canvas.width = Math.max(containerWidth, CANVAS_MIN_WIDTH);
        this.canvas.height = containerHeight;

        this.width = this.canvas.width;
        this.height = this.canvas.height;

        this.bricks.resize();

        // Keep paddle safe
        if (this.paddle.x > this.width - this.paddle.width) {
            this.paddle.x = this.width - this.paddle.width;
        }

        // If ball on paddle, sync
        if (this.ball.onPaddle) {
            this.ball.x = this.paddle.x + this.paddle.width / 2;
        }
    }

    update() {
        if (this.gameState.gameState !== 'PLAYING') return;

        this.paddle.update(this.input);
        this.ball.update(this.paddle, this.input);

        // Bricks Collision is handled in Bricks.js which emits events
        this.bricks.checkCollision(this.ball);
        this.bricks.updateBrickPositions();

        // Advance Mechanism
        let interval = 0;
        if (this.gameState.difficulty === 'normal' && this.gameState.level > 1) {
            interval = ADVANCE_INTERVAL_NORMAL;
        } else if (this.gameState.difficulty === 'fast') {
            interval = ADVANCE_INTERVAL_FAST;
        } else if (this.gameState.difficulty === 'hardcore') {
            interval = ADVANCE_INTERVAL_HARDCORE;
        }

        if (interval > 0 && Date.now() - this.lastAdvanceTime > interval) {
            this.bricks.shiftDown();
            this.lastAdvanceTime = Date.now();
        }

        // Update Particles
        this.particles.forEach((p, index) => {
            p.update();
            if (p.life <= 0) {
                this.particles.splice(index, 1);
            }
        });

        // Update Floating Texts
        this.floatingTexts.forEach((ft, index) => {
            ft.update();
            if (ft.life <= 0) {
                this.floatingTexts.splice(index, 1);
            }
        });

        // Check if blocks reached player
        if (this.bricks.getLowestY() >= this.paddle.getY()) {
            this.gameOver();
        }

        if (this.ball.y + this.ball.dy > this.height - BALL_RADIUS) {
            // Check paddle
            if (this.ball.x > this.paddle.x && this.ball.x < this.paddle.x + this.paddle.width) {
                // Hit paddle
                this.gameState.resetCombo();
                let hitPoint = this.ball.x - (this.paddle.x + this.paddle.width / 2);
                hitPoint = hitPoint / (this.paddle.width / 2);

                // 1. Base ricochet from where it hit the paddle
                let newDx = hitPoint * 6;

                // 2. Add paddle momentum (slice/push)
                newDx += this.paddle.dx * 0.25;

                // 3. Keep vertical velocity negative (bouncing up)
                let newDy = -Math.abs(this.ball.dy);

                // 4. Normalize speed to feel slick
                const currentSpeed = Math.sqrt(newDx * newDx + newDy * newDy);
                const targetSpeed = this.ball.speed || (Math.sqrt(4 * 4 + 4 * 4) * this.ball.launchSpeedMultiplier);

                this.ball.dx = (newDx / currentSpeed) * targetSpeed;
                this.ball.dy = (newDy / currentSpeed) * targetSpeed;

                // 5. Prevent shallow angles
                const minVy = targetSpeed * 0.25;
                if (Math.abs(this.ball.dy) < minVy) {
                    this.ball.dy = -minVy;
                    const signDx = this.ball.dx > 0 ? 1 : -1;
                    this.ball.dx = signDx * Math.sqrt(targetSpeed * targetSpeed - minVy * minVy);
                }

                // 6. Sticking Prevention
                this.ball.y = this.paddle.getY() - BALL_RADIUS - 1;
            } else {
                // Hit floor
                this.gameState.loseLife();
                this.canvas.classList.add('damage-flash');
                setTimeout(() => {
                    this.canvas.classList.remove('damage-flash');
                }, 500);

                if (this.gameState.lives > 0) {
                    this.resetBall();
                    this.gameState.resetCombo();
                }
            }
        }

        // Update Flash Timer
        if (this.rainbowFlashTimer > 0) {
            const glassOverlay = document.querySelector('.glass-overlay');
            if (glassOverlay) glassOverlay.classList.add('rainbow-border-active');
            setTimeout(() => {
                const el = document.querySelector('.glass-overlay');
                if (el) el.classList.remove('rainbow-border-active');
            }, this.rainbowFlashTimer);
            this.rainbowFlashTimer = 0;
        }
    }

    triggerRainbowFlash() {
        this.rainbowFlashTimer = 800;
    }

    draw() {
        if (this.gameState.gameState !== 'PLAYING') return;

        this.ctx.clearRect(0, 0, this.width, this.height);

        this.bricks.draw(this.ctx);
        this.particles.forEach(p => p.draw(this.ctx));
        this.floatingTexts.forEach(ft => ft.draw(this.ctx));
        this.ball.drawTrajectory(this.ctx, this.bricks);
        this.ball.draw(this.ctx);
        this.paddle.draw(this.ctx);

        this.uiManager.drawScoreInfo(this.ctx, this.width);
        this.uiManager.updateMobileControlsUI(this.ball.onPaddle);
    }

    loop() {
        if (this.gameState.gameState !== 'PLAYING') return;
        this.update();
        this.draw();
        requestAnimationFrame(() => this.loop());
    }
}
