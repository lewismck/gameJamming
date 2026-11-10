export class Fx {
    constructor() {
        this.flashes = [];
        this.rings = [];
        this.banner = null;
        this.shakeMag = 0;
        this.staticTicks = 0;
        this.staticMaxTicks = 18;
        this.reducedMotion = this._detectReducedMotion();

        // Performance quality guard
        this.qualityScale = 1.0;
        this.slowFrameStreak = 0;
        this.lastFrameTimestamp = null;
    }

    _detectReducedMotion() {
        if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
            try {
                return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            } catch {
                return false;
            }
        }
        return false;
    }

    recordFrameTime(nowMs) {
        if (this.lastFrameTimestamp !== null) {
            const dt = nowMs - this.lastFrameTimestamp;
            // Ignore tab switches (>150ms)
            if (dt > 23 && dt < 150) {
                this.slowFrameStreak++;
                if (this.slowFrameStreak > 90 && this.qualityScale > 0.5) {
                    this.qualityScale = 0.5;
                }
            } else if (dt <= 18 && this.slowFrameStreak > 0) {
                this.slowFrameStreak = Math.max(0, this.slowFrameStreak - 1);
            }
        }
        this.lastFrameTimestamp = nowMs;
    }

    reset() {
        this.flashes.length = 0;
        this.rings.length = 0;
        this.banner = null;
        this.shakeMag = 0;
        this.staticTicks = 0;
    }

    spawnBrickFlash(x, y, width = 44, height = 20, color = '#ffffff') {
        this.flashes.push({
            x: x - width / 2,
            y: y - height / 2,
            w: width,
            h: height,
            color,
            ticks: 3
        });
    }

    spawnShockwave(x, y, color = '#ff334b', maxRadius = 68) {
        this.rings.push({
            x,
            y,
            radius: 6,
            maxRadius,
            color,
            life: 1.0
        });
    }

    triggerShake(magnitude = 4) {
        if (this.reducedMotion) return;
        this.shakeMag = Math.min(8, Math.max(this.shakeMag, magnitude));
    }

    triggerStaticBurst(ticks = 18) {
        if (this.reducedMotion) return;
        this.staticTicks = ticks;
        this.staticMaxTicks = Math.max(1, ticks);
    }

    showBanner(text, color = '#00e5ff', durationTicks = 55) {
        this.banner = {
            text,
            color,
            ticks: durationTicks,
            maxTicks: durationTicks
        };
    }

    getShakeOffset() {
        if (this.reducedMotion || this.shakeMag <= 0.2) {
            return { x: 0, y: 0 };
        }
        return {
            x: (Math.random() - 0.5) * 2 * this.shakeMag,
            y: (Math.random() - 0.5) * 2 * this.shakeMag
        };
    }

    update() {
        if (this.shakeMag > 0) {
            this.shakeMag *= 0.82;
            if (this.shakeMag < 0.2) this.shakeMag = 0;
        }

        for (let i = this.flashes.length - 1; i >= 0; i--) {
            this.flashes[i].ticks--;
            if (this.flashes[i].ticks <= 0) {
                this.flashes.splice(i, 1);
            }
        }

        for (let i = this.rings.length - 1; i >= 0; i--) {
            const r = this.rings[i];
            r.radius += (r.maxRadius - r.radius) * 0.22;
            r.life -= 0.06;
            if (r.life <= 0) {
                this.rings.splice(i, 1);
            }
        }

        if (this.banner) {
            this.banner.ticks--;
            if (this.banner.ticks <= 0) {
                this.banner = null;
            }
        }

        if (this.staticTicks > 0) {
            this.staticTicks--;
        }
    }

    draw(ctx, viewWidth, viewHeight = 600) {
        if (!ctx) return;

        ctx.save();

        // 1-frame / 2-frame white phosphor impact flashes
        for (const f of this.flashes) {
            ctx.globalAlpha = f.ticks / 3;
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(Math.round(f.x), Math.round(f.y), Math.round(f.w), Math.round(f.h));
        }

        // Expanding shockwave rings for bombs / multiball
        for (const r of this.rings) {
            ctx.globalAlpha = Math.max(0, r.life * 0.75);
            ctx.strokeStyle = r.color;
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(r.x, r.y, Math.max(1, r.radius), 0, Math.PI * 2);
            ctx.stroke();
        }

        // Stage clear banner sweep
        if (this.banner && viewWidth) {
            const b = this.banner;
            const alpha = Math.min(1, (b.ticks / 12));
            ctx.globalAlpha = alpha * 0.92;
            ctx.fillStyle = 'rgba(7, 7, 12, 0.82)';
            ctx.fillRect(0, 180, viewWidth, 38);

            ctx.strokeStyle = b.color;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(0, 180);
            ctx.lineTo(viewWidth, 180);
            ctx.moveTo(0, 218);
            ctx.lineTo(viewWidth, 218);
            ctx.stroke();

            ctx.font = 'bold 14px "Press Start 2P", "Courier New", monospace';
            ctx.fillStyle = b.color;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(b.text, viewWidth / 2, 199);
        }

        // VHS static & tracking glitch bars on life lost
        if (this.staticTicks > 0 && !this.reducedMotion && viewWidth) {
            const progress = this.staticTicks / this.staticMaxTicks;
            const bandCount = 3;
            for (let i = 0; i < bandCount; i++) {
                const bandY = ((this.staticTicks * 47 + i * 173) % Math.max(1, viewHeight - 24));
                const bandH = 4 + (i % 2) * 6;
                ctx.globalAlpha = progress * 0.32;
                ctx.fillStyle = i % 2 === 0 ? '#ff334b' : '#7dffcf';
                ctx.fillRect(0, bandY, viewWidth, bandH);
            }

            // Sparse phosphor static snow speckles
            ctx.globalAlpha = progress * 0.45;
            ctx.fillStyle = '#ffffff';
            for (let s = 0; s < 18; s++) {
                const sx = (this.staticTicks * 97 + s * 53) % Math.max(1, viewWidth - 8);
                const sy = (this.staticTicks * 61 + s * 89) % Math.max(1, viewHeight - 8);
                ctx.fillRect(sx, sy, 6, 2);
            }
        }

        ctx.restore();
    }
}
