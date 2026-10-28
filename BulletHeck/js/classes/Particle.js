import { GameObject } from './GameObject.js';

const MAX_PARTICLE_POOL_SIZE = 300;
const particlePool = [];

export class Particle extends GameObject {
    constructor(x, y, dx, dy, color, size, lifespan) {
        super(x, y, size, size, color);
        this.dx = dx;
        this.dy = dy;
        this.lifespan = lifespan;
        this.initialLifespan = lifespan;
        this.alpha = 1;
    }

    reset(x, y, dx, dy, color, size, lifespan) {
        this.x = x;
        this.y = y;
        this.width = size;
        this.height = size;
        this.color = color;
        this.dx = dx;
        this.dy = dy;
        this.lifespan = lifespan;
        this.initialLifespan = lifespan;
        this.alpha = 1;
        this.active = true;
        return this;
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

export function acquireParticle(x, y, dx, dy, color, size, lifespan) {
    if (particlePool.length > 0) {
        const p = particlePool.pop();
        return p.reset(x, y, dx, dy, color, size, lifespan);
    }
    return new Particle(x, y, dx, dy, color, size, lifespan);
}

export function releaseParticle(p) {
    if (p instanceof Particle && particlePool.length < MAX_PARTICLE_POOL_SIZE) {
        p.active = false;
        particlePool.push(p);
    }
}

export function getParticlePoolSize() {
    return particlePool.length;
}

export function clearParticlePool() {
    particlePool.length = 0;
}
