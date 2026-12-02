import { PALETTE } from '../../config/palette.js';
import { FRAME_PX, TILE_PX } from '../layout.js';
import { getSpriteFrame } from '../spriteCache.js';
import { FIREBALL_SPRITE } from '../art/sprites/fx.js';
import { lerp } from '../tween.js';

export class ProjectileSystem {
    constructor(particles = null) {
        this.particles = particles;
        this.fireballs = [];
        this.beams = [];
        this.melees = [];
    }

    spawnFireball(from, to, durationMs, now = performance.now()) {
        this.fireballs.push({ from, to, start: now, duration: Math.max(1, durationMs) });
    }

    spawnBeam(from, to, durationMs, now = performance.now()) {
        this.beams.push({ from, to, start: now, duration: Math.max(1, durationMs) });
    }

    spawnMelee(from, to, durationMs, now = performance.now()) {
        this.melees.push({ from, to, start: now, duration: Math.max(1, durationMs) });
    }

    /** Pixel positions of active fireballs so lighting illuminates their path. */
    getLightSources() {
        const now = performance.now();
        return this.fireballs.map((fb) => {
            const t = Math.min(1, (now - fb.start) / fb.duration);
            return {
                px: FRAME_PX + lerp(fb.from.x, fb.to.x, t) * TILE_PX + 8,
                py: FRAME_PX + lerp(fb.from.y, fb.to.y, t) * TILE_PX + 8,
                radius: 36,
            };
        });
    }

    updateAndDraw(ctx, now = performance.now()) {
        // 1. Beams (cardinal & diagonal arcane rays)
        const activeBeams = [];
        for (const b of this.beams) {
            const age = now - b.start;
            if (age >= b.duration) continue;
            const x1 = FRAME_PX + b.from.x * TILE_PX + 8;
            const y1 = FRAME_PX + b.from.y * TILE_PX + 8;
            const x2 = FRAME_PX + b.to.x * TILE_PX + 8;
            const y2 = FRAME_PX + b.to.y * TILE_PX + 8;

            const flicker = Math.floor(now / 45) % 2 === 0;
            const dx = x2 - x1;
            const dy = y2 - y1;
            const steps = Math.max(Math.abs(dx), Math.abs(dy), 1);

            ctx.fillStyle = PALETTE.arcane;
            for (let i = 0; i <= steps; i++) {
                const px = Math.round(x1 + (dx * i) / steps);
                const py = Math.round(y1 + (dy * i) / steps);
                ctx.fillRect(px - 2, py - 2, 4, 4);
            }

            ctx.fillStyle = flicker ? PALETTE.white : PALETTE.gold;
            for (let i = 0; i <= steps; i++) {
                const px = Math.round(x1 + (dx * i) / steps);
                const py = Math.round(y1 + (dy * i) / steps);
                ctx.fillRect(px - 1, py - 1, 2, 2);
            }

            // Impact flash at target
            ctx.fillStyle = PALETTE.gold;
            ctx.fillRect(x2 - 3, y2 - 3, 6, 6);
            activeBeams.push(b);
        }
        this.beams = activeBeams;

        // 2. Fireballs
        const activeFb = [];
        for (const fb of this.fireballs) {
            const age = now - fb.start;
            if (age >= fb.duration) continue;
            const t = age / fb.duration;
            const px = Math.round(FRAME_PX + lerp(fb.from.x, fb.to.x, t) * TILE_PX);
            const py = Math.round(FRAME_PX + lerp(fb.from.y, fb.to.y, t) * TILE_PX);
            const frame = Math.floor((now / 1000) * FIREBALL_SPRITE.fps);
            const sp = getSpriteFrame('fireball', FIREBALL_SPRITE, frame);
            ctx.drawImage(sp.canvas, px, py);
            activeFb.push(fb);
        }
        this.fireballs = activeFb;

        // 3. Gremlin melee slashes
        const activeMelees = [];
        for (const m of this.melees) {
            const age = now - m.start;
            if (age >= m.duration) continue;
            const cx = FRAME_PX + m.to.x * TILE_PX + 8;
            const cy = FRAME_PX + m.to.y * TILE_PX + 8;
            const p = age / m.duration;
            ctx.fillStyle = p < 0.5 ? PALETTE.white : PALETTE.blood;
            const len = 5;
            for (let i = -len; i <= len; i++) {
                ctx.fillRect(cx + i, cy - i, 2, 2);
            }
            activeMelees.push(m);
        }
        this.melees = activeMelees;
    }
}
