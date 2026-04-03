import { GameObject } from './GameObject.js';

export class Particle extends GameObject {
    constructor(x, y, dx, dy, color, size, lifespan) {
        super(x, y, size, size, color);
        this.dx = dx;
        this.dy = dy;
        this.lifespan = lifespan;
        this.initialLifespan = lifespan;
        this.alpha = 1;
    }
    update() {
        this.x += this.dx;
        this.y += this.dy;
        this.lifespan--;
        this.alpha = this.lifespan / Math.max(1, this.initialLifespan);
        if (this.lifespan <= 0) this.active = false;
    }
    draw(context) {
        if (!this.active) return;
        context.save();
        context.globalAlpha = Math.max(0, this.alpha);
        super.draw(context);
        context.restore();
    }
}
