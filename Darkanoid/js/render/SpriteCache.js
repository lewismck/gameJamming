import { ROW_COLORS, SPECIAL_COLORS } from './palette.js';

export class SpriteCache {
    constructor() {
        this.cache = new Map();
        this.brickWidth = 0;
        this.brickHeight = 0;
        this.dpr = 1;
        this.margin = 6;
    }

    ensureConfig(brickWidth, brickHeight, dpr = 1) {
        const roundedW = Math.max(8, Math.round(brickWidth));
        const roundedH = Math.max(8, Math.round(brickHeight));
        const safeDpr = Math.max(1, Math.min(2.5, dpr || 1));

        if (
            this.brickWidth !== roundedW ||
            this.brickHeight !== roundedH ||
            this.dpr !== safeDpr
        ) {
            this.brickWidth = roundedW;
            this.brickHeight = roundedH;
            this.dpr = safeDpr;
            this.cache.clear();
        }
    }

    getBrickSprite(key, paletteEntry) {
        if (this.cache.has(key)) {
            return this.cache.get(key);
        }

        if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
            return null;
        }

        const canvas = document.createElement('canvas');
        const m = this.margin;
        const w = this.brickWidth;
        const h = this.brickHeight;

        canvas.width = Math.ceil((w + m * 2) * this.dpr);
        canvas.height = Math.ceil((h + m * 2) * this.dpr);

        const ctx = canvas.getContext && canvas.getContext('2d');
        if (!ctx) return null;

        if (typeof ctx.setTransform === 'function') {
            ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
        }

        this.drawBevelledBrick(ctx, m, m, w, h, paletteEntry);
        this.cache.set(key, canvas);
        return canvas;
    }

    drawBevelledBrick(ctx, x, y, w, h, pal) {
        ctx.save();

        // Outer ambient neon halo (baked once into sprite)
        ctx.fillStyle = pal.glow || 'rgba(0, 229, 255, 0.3)';
        ctx.fillRect(x - 2, y - 2, w + 4, h + 4);

        // Dark outer frame
        ctx.fillStyle = '#09080e';
        ctx.fillRect(x, y, w, h);

        // Main body fill
        ctx.fillStyle = pal.base;
        ctx.fillRect(x + 1, y + 1, w - 2, h - 2);

        // Top & left bevel highlight
        ctx.fillStyle = pal.hi;
        ctx.fillRect(x + 1, y + 1, w - 2, 3);
        ctx.fillRect(x + 1, y + 1, 3, h - 2);

        // Bottom & right bevel shadow
        ctx.fillStyle = pal.lo;
        ctx.fillRect(x + 1, y + h - 4, w - 2, 3);
        ctx.fillRect(x + w - 4, y + 1, 3, h - 2);

        // Subtle inner CRT scanline grooves
        ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
        for (let sy = y + 5; sy < y + h - 4; sy += 4) {
            ctx.fillRect(x + 4, sy, w - 8, 1);
        }

        // Corner rivets
        ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.fillRect(x + 3, y + 3, 2, 2);
        ctx.fillRect(x + w - 5, y + 3, 2, 2);

        ctx.restore();
    }

    drawBrick(ctx, x, y, w, h, key, pal) {
        this.ensureConfig(w, h, this.dpr);
        const sprite = this.getBrickSprite(key, pal);
        if (sprite && typeof ctx.drawImage === 'function') {
            ctx.drawImage(
                sprite,
                x - this.margin,
                y - this.margin,
                w + this.margin * 2,
                h + this.margin * 2
            );
        } else {
            this.drawBevelledBrick(ctx, x, y, w, h, pal);
        }
    }
}

export { ROW_COLORS, SPECIAL_COLORS };
