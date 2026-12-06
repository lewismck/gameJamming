import { PALETTE } from '../../config/palette.js';
import { FRAME_PX, TILE_PX } from '../layout.js';
import { getSpriteFrame } from '../spriteCache.js';
import { SKULL_SPRITE } from '../art/sprites/fx.js';

const PRESETS = {
    hit: { count: 10, colors: [PALETTE.ember, PALETTE.gold, PALETTE.white], speed: 28, life: 320, size: 2 },
    slash: { count: 8, colors: [PALETTE.steel, PALETTE.white, PALETTE.gold], speed: 34, life: 240, size: 1 },
    skull: { count: 12, colors: [PALETTE.bone, PALETTE.stoneLight, PALETTE.blood], speed: 24, life: 420, size: 2, skull: true },
    ember: { count: 4, colors: [PALETTE.fire, PALETTE.gold, PALETTE.ember], speed: 14, life: 380, size: 1 },
    gold: { count: 16, colors: [PALETTE.gold, PALETTE.white, PALETTE.fire], speed: 34, life: 520, size: 2 },
};

export class ParticleSystem {
    constructor() {
        this.items = [];
        this.skulls = [];
    }

    burst(tx, ty, kind = 'hit', now = performance.now()) {
        const spec = PRESETS[kind] || PRESETS.hit;
        const cx = FRAME_PX + tx * TILE_PX + TILE_PX / 2;
        const cy = FRAME_PX + ty * TILE_PX + TILE_PX / 2;

        for (let i = 0; i < spec.count; i++) {
            const angle = (Math.PI * 2 * i) / spec.count + (Math.random() - 0.5) * 0.5;
            const spd = spec.speed * (0.5 + Math.random() * 0.8);
            this.items.push({
                x: cx,
                y: cy,
                vx: Math.cos(angle) * spd,
                vy: Math.sin(angle) * spd - 6,
                color: spec.colors[i % spec.colors.length],
                size: spec.size,
                born: now,
                life: spec.life + Math.random() * 120,
            });
        }

        if (spec.skull) {
            this.skulls.push({ x: cx - 8, y: cy - 8, born: now, life: 520 });
        }
    }

    updateAndDraw(ctx, now = performance.now()) {
        const dtLast = 1 / 60;
        const alive = [];
        for (const p of this.items) {
            const age = now - p.born;
            if (age >= p.life) continue;
            const t = age / 1000;
            const px = Math.round(p.x + p.vx * t);
            const py = Math.round(p.y + p.vy * t + 18 * t * t);
            ctx.fillStyle = p.color;
            const sz = age > p.life * 0.65 ? 1 : p.size;
            ctx.fillRect(px, py, sz, sz);
            alive.push(p);
        }
        this.items = alive;

        const aliveSkulls = [];
        for (const s of this.skulls) {
            const age = now - s.born;
            if (age >= s.life) continue;
            const rise = Math.round((age / s.life) * 8);
            const sp = getSpriteFrame('skull', SKULL_SPRITE, 0);
            ctx.save();
            ctx.globalAlpha = Math.max(0, 1 - age / s.life);
            ctx.drawImage(sp.canvas, s.x, s.y - rise);
            ctx.restore();
            aliveSkulls.push(s);
        }
        this.skulls = aliveSkulls;
        return dtLast;
    }
}
