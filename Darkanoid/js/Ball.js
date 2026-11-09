import { BALL_RADIUS, PADDLE_HEIGHT, PADDLE_BOTTOM_GAP } from './Config.js';
import { getBallHeatColor } from './render/palette.js';

export class Ball {
    constructor(canvas) {
        this.canvas = canvas;
        this.radius = BALL_RADIUS;
        this.launchSpeedMultiplier = 1.0;
        this.trail = [];
        this.reset();
    }

    setSpeedMultiplier(multiplier) {
        this.launchSpeedMultiplier = multiplier;
    }

    reset() {
        this.onPaddle = true;
        this.launchAngle = -45 * (Math.PI / 180);
        this.speed = Math.sqrt(4 * 4 + 4 * 4) * this.launchSpeedMultiplier; // Base speed approx 5.65
        this.dx = this.speed * Math.cos(this.launchAngle);
        this.dy = this.speed * Math.sin(this.launchAngle);
        this.x = 0;
        this.y = 0;
        this.trail = [];
    }

    update(paddle, input) {
        if (this.onPaddle) {
            const paddleY = typeof paddle.getY === 'function'
                ? paddle.getY()
                : (this.canvas.height - PADDLE_BOTTOM_GAP - PADDLE_HEIGHT);
            this.x = paddle.x + paddle.width / 2;
            this.y = paddleY - this.radius;
            this.trail.length = 0;

            // Adjust launch angle
            if (input && input.keys && input.keys.a) {
                this.launchAngle -= 2 * (Math.PI / 180);
            } else if (input && input.keys && input.keys.d) {
                this.launchAngle += 2 * (Math.PI / 180);
            }

            // Clamp angle (-170 to -10 degrees)
            const minAngle = -170 * (Math.PI / 180);
            const maxAngle = -10 * (Math.PI / 180);
            if (this.launchAngle < minAngle) this.launchAngle = minAngle;
            if (this.launchAngle > maxAngle) this.launchAngle = maxAngle;

            // Update launch vector
            this.dx = this.speed * Math.cos(this.launchAngle);
            this.dy = this.speed * Math.sin(this.launchAngle);
        } else {
            this.trail.push({ x: this.x, y: this.y });
            if (this.trail.length > 6) {
                this.trail.shift();
            }

            this.x += this.dx;
            this.y += this.dy;

            // Wall collision (Side)
            if (this.x + this.dx > this.canvas.width - this.radius || this.x + this.dx < this.radius) {
                this.dx = -this.dx;
            }
            // Wall collision (Top)
            if (this.y + this.dy < this.radius) {
                this.dy = -this.dy;
            }
        }
    }

    draw(ctx, combo = 0, maxTrail = 6) {
        if (!ctx) return;
        const heat = getBallHeatColor(combo);

        ctx.save();

        // Fading phosphor afterimage trail
        if (!this.onPaddle && maxTrail > 0 && this.trail.length > 0) {
            const startIdx = Math.max(0, this.trail.length - maxTrail);
            for (let i = startIdx; i < this.trail.length; i++) {
                const pt = this.trail[i];
                const progress = (i - startIdx + 1) / (this.trail.length - startIdx + 1);
                const r = Math.max(2, this.radius * (0.35 + progress * 0.55));
                ctx.globalAlpha = progress * 0.42;
                ctx.fillStyle = heat.halo;
                ctx.beginPath();
                ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        // Outer phosphor halo
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = heat.halo;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius + 3, 0, Math.PI * 2);
        ctx.fill();

        // Bright solid core
        ctx.globalAlpha = 1.0;
        ctx.fillStyle = heat.core;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();

        // Specular pixel glint
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(this.x - this.radius * 0.45), Math.round(this.y - this.radius * 0.45), 2, 2);

        ctx.restore();
    }

    drawTrajectory(ctx, bricksModule) {
        if (!this.onPaddle || !ctx) return;

        let ghostX = this.x;
        let ghostY = this.y;
        let ghostDx = this.dx;
        let ghostDy = this.dy;

        const points = [];
        let hitBrick = false;

        for (let step = 0; step < 85; step++) {
            ghostX += ghostDx;
            ghostY += ghostDy;

            if (ghostX + ghostDx > this.canvas.width - this.radius || ghostX + ghostDx < this.radius) {
                ghostDx = -ghostDx;
            }
            if (ghostY + ghostDy < this.radius) {
                ghostDy = -ghostDy;
            } else if (ghostY + ghostDy > this.canvas.height - this.radius) {
                ghostDy = -ghostDy;
            }

            if (bricksModule && bricksModule.isBrickAt(ghostX, ghostY)) {
                hitBrick = true;
            }

            if (step % 3 === 0 || hitBrick) {
                points.push({ x: ghostX, y: ghostY });
            }

            if (hitBrick) break;
        }

        ctx.save();
        for (let i = 0; i < points.length; i++) {
            const pt = points[i];
            const alpha = Math.max(0.12, (1 - i / (points.length + 2)) * 0.65);
            ctx.fillStyle = `rgba(125, 255, 207, ${alpha.toFixed(3)})`;
            ctx.fillRect(Math.round(pt.x - 1.5), Math.round(pt.y - 1.5), 3, 3);
        }

        // Glowing target ring at predicted impact point
        if (points.length > 0) {
            const end = points[points.length - 1];
            ctx.strokeStyle = 'rgba(0, 229, 255, 0.75)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(end.x, end.y, this.radius * 0.85, 0, Math.PI * 2);
            ctx.stroke();
        }
        ctx.restore();
    }
}
