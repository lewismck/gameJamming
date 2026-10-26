import { GameObject } from './GameObject.js';
import { gameCanvasWidth, gameCanvasHeight, baseEnemyBulletSpeed, maxEnemyBulletSpeed } from '../constants.js';
import { difficultyTimer } from '../game.js';

export class Bullet extends GameObject {
    constructor(x, y, dx, dy, isPlayerBullet = false, color = null, size = null, speed = null, shape = 'rect') {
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

        // Rotation for enemy bullets
        this.angle = 0;
        this.rotationSpeed = 0;
        if (!this.isPlayerBullet) {
            this.rotationSpeed = (Math.random() - 0.5) * 0.4; // Random spin speed
        }
    }
    update() {
        this.x += this.dx * this.speed;
        this.y += this.dy * this.speed;
        this.angle += this.rotationSpeed;

        const checkX = this.shape === 'circle' ? this.x - this.radius : this.x;
        const checkY = this.shape === 'circle' ? this.y - this.radius : this.y;
        if (checkX > gameCanvasWidth || checkX + this.width < 0 ||
            checkY > gameCanvasHeight || checkY + this.height < 0) {
            this.active = false;
        }
    }
    drawPlayer(context) {
        context.save();
        const centerX = this.x + (this.shape === 'circle' ? this.radius : this.width / 2);
        const centerY = this.y + (this.shape === 'circle' ? this.radius : this.height / 2);
        context.translate(centerX, centerY);
        context.rotate(this.angle);

        // Glow Effect
        context.shadowBlur = 10;
        context.shadowColor = this.color;

        context.fillStyle = this.color;
        if (this.shape === 'circle') {
            context.beginPath();
            context.arc(0, 0, this.radius, 0, Math.PI * 2);
            context.fill();
        } else {
            // Main body - centered at (0,0)
            context.fillRect(-this.width / 2, -this.height / 2, this.width, this.height);

            // White Core for "Energy" look
            context.fillStyle = 'white';
            context.shadowBlur = 0; // No shadow for core
            const coreMargin = 2;
            context.fillRect(-this.width / 2 + coreMargin, -this.height / 2 + coreMargin, this.width - coreMargin * 2, this.height - coreMargin * 2);
        }
        context.restore();
    }
    drawEnemy(context) {
        context.save();
        const centerX = this.x + (this.shape === 'circle' ? this.radius : this.width / 2);
        const centerY = this.y + (this.shape === 'circle' ? this.radius : this.height / 2);
        context.translate(centerX, centerY);
        context.rotate(this.angle);

        context.fillStyle = this.color;
        if (this.shape === 'circle') {
            context.beginPath();
            context.arc(0, 0, this.radius, 0, Math.PI * 2);
            context.fill();
        } else {
            context.fillRect(-this.width / 2, -this.height / 2, this.width, this.height);
        }
        context.restore();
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
