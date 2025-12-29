import { BALL_RADIUS, PADDLE_HEIGHT } from './Config.js';

export class Ball {
    constructor(canvas) {
        this.canvas = canvas;
        this.radius = BALL_RADIUS;
        this.launchSpeedMultiplier = 1.0;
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
        this.x = 0; // Set by update when on paddle
        this.y = 0;
    }

    update(paddle, input) {
        if (this.onPaddle) {
            this.x = paddle.x + paddle.width / 2;
            this.y = this.canvas.height - PADDLE_HEIGHT - this.radius;

            // Adjust launch angle
            if (input.keys.a) {
                this.launchAngle -= 2 * (Math.PI / 180);
            } else if (input.keys.d) {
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
            // Bottom collision is handled by Game (death check) or Paddle check
        }
    }

    draw(ctx) {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = '#fff';
        ctx.fill();
        ctx.closePath();
    }

    drawTrajectory(ctx, bricksModule) {
        if (!this.onPaddle) return;

        let ghostX = this.x;
        let ghostY = this.y;
        let ghostDx = this.dx;
        let ghostDy = this.dy;

        ctx.beginPath();
        ctx.moveTo(ghostX, ghostY);

        for (let step = 0; step < 200; step++) {
            ghostX += ghostDx;
            ghostY += ghostDy;

            // Wall collisions
            if (ghostX + ghostDx > this.canvas.width - this.radius || ghostX + ghostDx < this.radius) {
                ghostDx = -ghostDx;
            }
            if (ghostY + ghostDy < this.radius) {
                ghostDy = -ghostDy;
            } else if (ghostY + ghostDy > this.canvas.height - this.radius) {
                ghostDy = -ghostDy;
            }

            // Brick collision simulation
            // We need to import or pass brick checking logic. 
            // For now, minimal AABB check matching current Bricks state
            let hitBrick = false;
            // Accessing bricks data directly is tricky if not passed.
            // Using bricksModule.checkCollisionPoint(x, y) might be better?
            // Actually reusing the full logic is expensive.
            // Simplistic check:
            if (bricksModule && bricksModule.isBrickAt(ghostX, ghostY)) {
                hitBrick = true;
            }

            ctx.lineTo(ghostX, ghostY);

            if (hitBrick) break;
        }

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.setLineDash([5, 5]);
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.lineWidth = 1;
    }
}
