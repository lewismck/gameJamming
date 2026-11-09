export class Background {
    constructor(view) {
        this.view = view;
        this.scrollOffset = 0;
        this.tick = 0;
        this.dustMotes = [];
        this.reducedMotion = false;
        this.qualityScale = 1;
        this._initDust(22);
    }

    _initDust(count) {
        this.dustMotes = [];
        const w = (this.view && this.view.width) || 400;
        const h = (this.view && this.view.height) || 600;

        for (let i = 0; i < count; i++) {
            this.dustMotes.push({
                x: Math.random() * w,
                y: Math.random() * h,
                vx: (Math.random() - 0.5) * 0.25,
                vy: -0.15 - Math.random() * 0.25,
                size: Math.random() < 0.3 ? 2 : 1,
                phase: Math.random() * Math.PI * 2,
                hue: Math.random() < 0.5 ? '125, 255, 207' : '0, 229, 255'
            });
        }
    }

    setQuality(scale = 1, reducedMotion = false) {
        this.qualityScale = scale;
        this.reducedMotion = reducedMotion;
    }

    update(dangerRatio = 0) {
        this.tick++;
        if (this.reducedMotion) return;

        const speed = 0.35 + Math.max(0, Math.min(1, dangerRatio)) * 0.85;
        this.scrollOffset = (this.scrollOffset + speed) % 32;

        const w = (this.view && this.view.width) || 400;
        const h = (this.view && this.view.height) || 600;

        for (const m of this.dustMotes) {
            m.x += m.vx;
            m.y += m.vy;
            m.phase += 0.04;

            if (m.y < 0) m.y = h;
            if (m.x < 0) m.x = w;
            if (m.x > w) m.x = 0;
        }
    }

    draw(ctx, dangerRatio = 0) {
        if (!ctx) return;
        const w = (this.view && this.view.width) || 400;
        const h = (this.view && this.view.height) || 600;
        const clampDanger = Math.max(0, Math.min(1, dangerRatio));

        ctx.save();

        // Deep cabinet background gradient
        if (typeof ctx.createLinearGradient === 'function') {
            const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
            bgGrad.addColorStop(0, '#050509');
            bgGrad.addColorStop(0.55, '#08070f');
            bgGrad.addColorStop(1, clampDanger > 0.55 ? '#1b0812' : '#0d0a18');
            ctx.fillStyle = bgGrad;
            ctx.fillRect(0, 0, w, h);
        } else {
            ctx.fillStyle = '#07070a';
            ctx.fillRect(0, 0, w, h);
        }

        // Receding perspective synth-grid in the lower 65% of the CRT
        const horizonY = Math.floor(h * 0.34);
        const gridR = Math.round(0 + clampDanger * 255);
        const gridG = Math.round(229 * (1 - clampDanger * 0.75));
        const gridB = Math.round(255 * (1 - clampDanger * 0.6));
        const gridAlpha = 0.075 + clampDanger * 0.08;

        ctx.strokeStyle = `rgba(${gridR}, ${gridG}, ${gridB}, ${gridAlpha.toFixed(3)})`;
        ctx.lineWidth = 1;

        // Perspective radial lines from vanishing point
        const centerX = w / 2;
        const numCols = 9;
        ctx.beginPath();
        for (let i = -numCols; i <= numCols; i++) {
            const topX = centerX + i * (w * 0.045);
            const bottomX = centerX + i * (w * 0.18);
            ctx.moveTo(topX, horizonY);
            ctx.lineTo(bottomX, h);
        }

        // Horizontal perspective scan bars
        const gridHeight = h - horizonY;
        const numRows = 8;
        const normalizedScroll = (this.scrollOffset % 32) / 32;
        for (let r = 0; r < numRows; r++) {
            const t = (r + normalizedScroll) / numRows;
            const curvedT = t * t; // Quadratic perspective spacing
            const y = horizonY + curvedT * gridHeight;
            ctx.moveTo(0, y);
            ctx.lineTo(w, y);
        }
        ctx.stroke();

        // Drifting arcade dust motes
        const moteLimit = Math.floor(this.dustMotes.length * this.qualityScale);
        for (let i = 0; i < moteLimit; i++) {
            const m = this.dustMotes[i];
            const alpha = 0.12 + Math.sin(m.phase) * 0.08;
            ctx.fillStyle = `rgba(${m.hue}, ${Math.max(0.03, alpha).toFixed(3)})`;
            ctx.fillRect(Math.round(m.x), Math.round(m.y), m.size, m.size);
        }

        // Occasional dying-phosphor dead pixel sparkle
        if (!this.reducedMotion && (this.tick % 90) < 4) {
            const px = ((this.tick * 73) % Math.max(1, w - 20)) + 10;
            const py = ((this.tick * 41) % Math.max(1, h - 60)) + 30;
            ctx.fillStyle = 'rgba(125, 255, 207, 0.25)';
            ctx.fillRect(px, py, 2, 2);
        }

        ctx.restore();
    }
}
