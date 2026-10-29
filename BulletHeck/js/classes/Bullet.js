import { GameObject } from './GameObject.js';
import { gameCanvasWidth, gameCanvasHeight, baseEnemyBulletSpeed, maxEnemyBulletSpeed } from '../constants.js';
import { difficultyTimer } from '../game.js';
import { drawPlayerBullet } from '../render/playerArt.js';
import { drawEnemyBullet } from '../render/enemyArt.js';

export class Bullet extends GameObject {
    constructor(x, y, dx, dy, isPlayerBullet = false, color = null, size = null, speed = null, shape = 'rect', options = {}) {
        const defaultSize = isPlayerBullet ? 8 : 10;
        const defaultColor = isPlayerBullet ? '#A7F3D0' : '#FCA5A5';
        const finalSize = size !== null ? size : defaultSize;
        const finalColor = color !== null ? color : defaultColor;

        super(x, y, finalSize, finalSize, finalColor);
        this.radius = finalSize / 2;
        this.shape = shape;

        this.speed = speed !== null ? speed : (isPlayerBullet ? 7 : (baseEnemyBulletSpeed + (difficultyTimer / 3600) * (maxEnemyBulletSpeed - baseEnemyBulletSpeed)));
        this.dx = dx;
        this.dy = dy;
        this.isPlayerBullet = isPlayerBullet;
        this.damage = (this.shape === 'circle' && !this.isPlayerBullet) ? 2 : 1;

        // Kinematic modifiers (for boss patterns, homing, and upgrades)
        this.delay = options.delay || 0;
        this.accel = options.accel || 0;
        this.curve = options.curve || 0;
        this.minSpeed = options.minSpeed !== undefined ? options.minSpeed : 0.2;
        this.maxSpeed = options.maxSpeed !== undefined ? options.maxSpeed : 16;
        this.retargetFrames = options.retargetAt || 0;
        this.retargetTarget = options.retargetTarget || null;
        this.retargetSpeed = options.retargetSpeed !== undefined ? options.retargetSpeed : null;
        this.pierceRemaining = options.pierceRemaining || 0;
        this.bouncesRemaining = options.bouncesRemaining || 0;
        this.hitEnemies = new Set();

        // Rotation for enemy bullets
        this.angle = 0;
        this.rotationSpeed = 0;
        if (!this.isPlayerBullet) {
            this.rotationSpeed = (Math.random() - 0.5) * 0.4; // Random spin speed
        }
    }
    update() {
        if (this.delay > 0) {
            this.delay--;
            this.angle += this.rotationSpeed;
            return;
        }

        if (this.retargetFrames > 0) {
            this.retargetFrames--;
            if (this.retargetFrames === 0 && this.retargetTarget) {
                const target = this.retargetTarget;
                const tx = (typeof target.x === 'number' ? target.x : 0) + (target.width ? target.width / 2 : 0);
                const ty = (typeof target.y === 'number' ? target.y : 0) + (target.height ? target.height / 2 : 0);
                const cx = this.x + this.width / 2;
                const cy = this.y + this.height / 2;
                const ang = Math.atan2(ty - cy, tx - cx);
                this.dx = Math.cos(ang);
                this.dy = Math.sin(ang);
                if (this.retargetSpeed !== null && this.retargetSpeed !== undefined) {
                    this.speed = this.retargetSpeed;
                }
            }
        }

        if (this.curve) {
            const curAng = Math.atan2(this.dy, this.dx) + this.curve;
            this.dx = Math.cos(curAng);
            this.dy = Math.sin(curAng);
        }

        if (this.accel) {
            this.speed += this.accel;
            if (this.speed < this.minSpeed) this.speed = this.minSpeed;
            if (this.speed > this.maxSpeed) this.speed = this.maxSpeed;
        }

        this.x += this.dx * this.speed;
        this.y += this.dy * this.speed;
        this.angle += this.rotationSpeed;

        if (this.isPlayerBullet && this.bouncesRemaining > 0) {
            if (this.x <= 0) {
                this.dx = Math.abs(this.dx);
                this.bouncesRemaining--;
                this.x = 0;
            } else if (this.x + this.width >= gameCanvasWidth) {
                this.dx = -Math.abs(this.dx);
                this.bouncesRemaining--;
                this.x = Math.max(0, gameCanvasWidth - this.width);
            }
            if (this.y <= 0) {
                this.dy = Math.abs(this.dy);
                this.bouncesRemaining--;
                this.y = 0;
            }
        }

        const checkX = this.shape === 'circle' ? this.x - this.radius : this.x;
        const checkY = this.shape === 'circle' ? this.y - this.radius : this.y;
        if (checkX > gameCanvasWidth || checkX + this.width < 0 ||
            checkY > gameCanvasHeight || checkY + this.height < 0) {
            this.active = false;
        }
    }
    drawPlayer(context) {
        drawPlayerBullet(context, this);
    }
    drawEnemy(context) {
        drawEnemyBullet(context, this);
    }
    draw(context) {
        if (!this.active) return;
        if (this.isPlayerBullet) {
            this.drawPlayer(context);
        } else {
            this.drawEnemy(context);
        }
    }
}
