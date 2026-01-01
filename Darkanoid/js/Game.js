import { Input } from './Input.js';
import { Paddle } from './Paddle.js';
import { Ball } from './Ball.js';
import { Bricks } from './Bricks.js';
import { Particle } from './Particle.js';
import { FloatingText } from './FloatingText.js';
import { PADDLE_WIDTH, CANVAS_MIN_WIDTH, BALL_RADIUS, ADVANCE_INTERVAL_NORMAL, ADVANCE_INTERVAL_FAST, ADVANCE_INTERVAL_HARDCORE } from './Config.js';

export class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');

        // UI Elements
        this.startMenu = document.getElementById('start-menu');
        this.gameOverScreen = document.getElementById('game-over-screen');
        this.finalScoreElement = document.getElementById('final-score');
        this.startButton = document.getElementById('start-button');
        this.restartButton = document.getElementById('restart-button');
        this.toggleTouchStart = document.getElementById('toggle-touch-start');
        this.toggleTouchOver = document.getElementById('toggle-touch-over');
        this.difficultyButtons = document.querySelectorAll('.difficulty-btn');

        // Mobile/Touch UI
        this.btnAngleLeft = document.getElementById('btn-angle-left');
        this.btnAngleRight = document.getElementById('btn-angle-right');
        this.btnLaunch = document.getElementById('btn-launch');

        // State
        this.width = this.canvas.width;
        this.height = this.canvas.height;
        this.gameState = 'MENU'; // MENU, PLAYING, GAMEOVER
        this.score = 0;
        this.lives = 3;
        this.combo = 0;
        this.level = 1;
        this.difficulty = 'normal';
        this.lastAdvanceTime = 0;
        this.rainbowFlashTimer = 0;

        // Components
        this.input = new Input(this.canvas);
        this.paddle = new Paddle(this.canvas);
        this.ball = new Ball(this.canvas);
        this.bricks = new Bricks(this.canvas);
        this.particles = [];
        this.floatingTexts = [];

        this._setupEvents();

        // Initial Resize
        this.resize();
    }

    _setupEvents() {
        this.startButton.addEventListener('click', () => this.startGame());
        this.restartButton.addEventListener('click', () => this.startGame());

        // Difficulty Selection
        this.difficultyButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                this.setDifficulty(btn.dataset.diff);
            });
        });

        const toggleHandler = () => {
            const enabled = this.input.toggleTouchControls();
            this.updateTouchToggleUI(enabled);
        };
        this.toggleTouchStart.addEventListener('click', toggleHandler);
        this.toggleTouchOver.addEventListener('click', toggleHandler);

        // Setup angle buttons via Input helper
        this.input.bindButton(this.btnAngleLeft, 'state', 'a');
        this.input.bindButton(this.btnAngleRight, 'state', 'd');
        this.input.bindButton(this.btnLaunch, 'click', () => {
            this.ball.onPaddle = false;
        });

        // Setup swipe/launch callbacks
        this.input.onSwipeUp = () => {
            if (this.ball.onPaddle) this.ball.onPaddle = false;
        };
        this.input.onLaunch = () => {
            if (this.ball.onPaddle) this.ball.onPaddle = false;
        };

        this.updateTouchToggleUI(this.input.touchControlsEnabled);
    }

    setDifficulty(level) {
        this.difficulty = level;
        // Styling
        this.difficultyButtons.forEach(btn => {
            if (btn.dataset.diff === level) {
                btn.classList.add('selected');
            } else {
                btn.classList.remove('selected');
            }
        });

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

    updateTouchToggleUI(enabled) {
        const text = enabled ? "Touch Controls: ON" : "Touch Controls: OFF";
        this.toggleTouchStart.innerText = text;
        this.toggleTouchOver.innerText = text;
    }

    startGame() {
        this.gameState = 'PLAYING';
        this.startMenu.style.display = 'none';
        this.gameOverScreen.style.display = 'none';
        this.score = 0;
        this.lives = 3;
        this.combo = 0;
        this.level = 1;
        this.lastAdvanceTime = Date.now();

        this.bricks.reset();
        this.paddle.reset();
        this.ball.reset();

        // Start Loop
        this.loop();
    }

    gameOver() {
        this.gameState = 'GAMEOVER';
        this.finalScoreElement.innerHTML = `<div>Final Score: ${this.score}</div> <div>Final Level: ${this.level}</div> <div>Difficulty: ${this.difficulty}</div>`;
        this.gameOverScreen.style.display = 'flex';
        this.updateMobileControlsUI();
    }

    updateMobileControlsUI() {
        if (this.gameState === 'PLAYING' && this.ball.onPaddle && this.input.touchControlsEnabled) {
            this.btnAngleLeft.style.display = 'flex';
            this.btnAngleRight.style.display = 'flex';
            this.btnLaunch.style.display = 'flex';
        } else {
            this.btnAngleLeft.style.display = 'none';
            this.btnAngleRight.style.display = 'none';
            this.btnLaunch.style.display = 'none';
        }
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
        if (this.gameState !== 'PLAYING') return;

        this.paddle.update(this.input);
        this.ball.update(this.paddle, this.input);

        // Bricks Collision
        const collisionResult = this.bricks.checkCollision(this.ball);
        if (collisionResult.hit) {
            for (let i = 0; i < collisionResult.scoreIncrement; i++) {
                this.combo++;
                this.score += this.combo;
            }

            // Spawn Particles
            if (collisionResult.hitInfo) {
                const { x, y, color } = collisionResult.hitInfo;
                for (let i = 0; i < 8; i++) {
                    this.particles.push(new Particle(x, y, color));
                }
                if (collisionResult.isBomb) {
                    //Extra particles for bombs
                    for (let i = 0; i < 16; i++) {
                        this.particles.push(new Particle(x, y, '#ffd2d2ff'));
                    }
                }
            }

            if (collisionResult.allClear) {
                this.level++;
                // this.lives++; // Maybe too OP with bonus lives
                this.bricks.reset();
                this.ball.reset(); // Reset ball to paddle
                this.ball.onPaddle = true;
                this.lastAdvanceTime = Date.now(); // Reset timer for next level
            }

            if (collisionResult.bonusHit) {
                if (collisionResult.bonusType === 'POINTS') {
                    this.score += 50;
                    this.floatingTexts.push(new FloatingText(collisionResult.hitInfo.x, collisionResult.hitInfo.y, '+50', '#FFD700'));
                } else if (collisionResult.bonusType === 'LIFE') {
                    this.lives++;
                    this.floatingTexts.push(new FloatingText(collisionResult.hitInfo.x, collisionResult.hitInfo.y, '+', '#00FF00'));
                }
                this.triggerRainbowFlash();
            }
        }

        // Update Bricks 
        this.bricks.update();

        // Advance Mechanism
        let interval = 0;
        if (this.difficulty === 'normal' && this.level > 1) {
            interval = ADVANCE_INTERVAL_NORMAL;
        } else if (this.difficulty === 'fast') {
            interval = ADVANCE_INTERVAL_FAST;
        } else if (this.difficulty === 'hardcore') {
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
                this.combo = 0; // Reset combo
                let hitPoint = this.ball.x - (this.paddle.x + this.paddle.width / 2);
                hitPoint = hitPoint / (this.paddle.width / 2);

                this.ball.dx = hitPoint * 6;
                this.ball.dy = -this.ball.dy;
            } else {
                // Hit floor
                this.lives--;
                this.canvas.classList.add('damage-flash');
                setTimeout(() => {
                    this.canvas.classList.remove('damage-flash');
                }, 500);

                if (this.lives <= 0) {
                    this.gameOver();
                } else {
                    this.resetBall();
                    this.combo = 0; // Reset combo on life loss
                }
            }
        }

        // Update Flash Timer
        if (this.rainbowFlashTimer > 0) {
            this.canvas.classList.add('rainbow-border-active');
            setTimeout(() => {
                this.canvas.classList.remove('rainbow-border-active');
            }, this.rainbowFlashTimer);
            this.rainbowFlashTimer = 0;
        }
    }

    triggerRainbowFlash() {
        this.rainbowFlashTimer = 800;
    }

    draw() {
        if (this.gameState !== 'PLAYING') return;

        this.ctx.clearRect(0, 0, this.width, this.height);

        this.bricks.draw(this.ctx);
        this.particles.forEach(p => p.draw(this.ctx));
        this.floatingTexts.forEach(ft => ft.draw(this.ctx));
        this.ball.drawTrajectory(this.ctx, this.bricks);
        this.ball.draw(this.ctx);
        this.paddle.draw(this.ctx);

        // UI
        this.ctx.font = '16px Arial';
        this.ctx.fillStyle = '#fff';
        this.ctx.textAlign = 'left';
        this.ctx.fillText('Score: ' + this.score, 15, 17);
        this.ctx.textAlign = 'center';
        this.ctx.fillText('Level: ' + this.level, this.width / 2, 17);
        this.ctx.textAlign = 'right';
        this.ctx.fillText('Lives: ' + this.lives, this.width - 15, 17);
        this.ctx.textAlign = 'left';

        this.updateMobileControlsUI();
    }

    loop() {
        if (this.gameState !== 'PLAYING') return;
        this.update();
        this.draw();
        requestAnimationFrame(() => this.loop());
    }
}
