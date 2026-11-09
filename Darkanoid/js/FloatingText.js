export class FloatingText {
    constructor(x, y, text, color) {
        this.x = x;
        this.y = y;
        this.text = text;
        this.color = color;
        this.life = 1.0;
        this.dy = -1.35;
        this.decay = 0.02;
    }

    update() {
        this.y += this.dy;
        this.life -= this.decay;
        this.dy *= 0.96;
    }

    draw(ctx) {
        if (!ctx || this.life <= 0) return;
        ctx.save();
        ctx.globalAlpha = Math.max(0, this.life);
        ctx.font = 'bold 13px "Press Start 2P", "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // Crisp dark arcade drop-outline
        ctx.fillStyle = '#050508';
        ctx.fillText(this.text, Math.round(this.x) + 2, Math.round(this.y) + 2);
        ctx.fillText(this.text, Math.round(this.x) - 1, Math.round(this.y) - 1);

        ctx.fillStyle = this.color;
        ctx.fillText(this.text, Math.round(this.x), Math.round(this.y));
        ctx.restore();
    }
}
