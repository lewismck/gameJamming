export class Particle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.color = color;
        this.dx = (Math.random() - 0.5) * 7.5;
        this.dy = (Math.random() - 0.7) * 6.5;
        this.gravity = 0.16;
        this.size = Math.random() < 0.45 ? 4 : 3;
        this.life = 1.0;
        this.decay = Math.random() * 0.025 + 0.022;
    }

    update() {
        this.x += this.dx;
        this.y += this.dy;
        this.dy += this.gravity;
        this.dx *= 0.98;
        this.life -= this.decay;
    }

    draw(ctx) {
        if (!ctx || this.life <= 0) return;
        ctx.save();
        ctx.globalAlpha = Math.max(0, this.life);
        ctx.fillStyle = this.color;

        const s = this.size;
        ctx.fillRect(Math.round(this.x - s / 2), Math.round(this.y - s / 2), s, s);

        if (this.life > 0.65) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(Math.round(this.x - 1), Math.round(this.y - 1), 1.5, 1.5);
        }
        ctx.restore();
    }
}
