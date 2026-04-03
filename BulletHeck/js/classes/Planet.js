import { GameObject } from './GameObject.js';
import { gameCanvasHeight } from '../constants.js';

export class Planet extends GameObject {
    constructor(x, y, radius, speed, color, hasRings, ringColor) {
        super(x, y - radius, radius * 2, radius * 2, color);
        this.radius = radius;
        this.speedY = speed;
        this.hasRings = hasRings;
        this.ringColor = ringColor;
        this.angle = Math.random() * Math.PI * 2;
    }

    update() {
        this.y += this.speedY;
        if (this.y > gameCanvasHeight + this.radius * 2) {
            this.active = false;
        }
    }

    draw(context) {
        if (!this.active) return;
        context.save();
        context.globalAlpha = 0.6;

        context.fillStyle = this.color;
        context.beginPath();
        context.arc(this.x + this.radius, this.y + this.radius, this.radius, 0, Math.PI * 2);
        context.fill();

        if (this.hasRings) {
            context.strokeStyle = this.ringColor;
            context.lineWidth = Math.max(2, this.radius / 10);
            context.beginPath();
            context.ellipse(this.x + this.radius, this.y + this.radius,
                this.radius * 1.8, this.radius * 0.6,
                this.angle, 0, Math.PI * 2);
            context.stroke();
        }
        context.restore();
    }
}
