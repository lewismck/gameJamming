import { FRAME_PX, TILE_PX } from '../layout.js';
import { getSpriteFrame } from '../spriteCache.js';
import { FIRE_FLARE } from '../art/sprites/tiles.js';
import {
    SPIKE_POKE_N,
    SPIKE_POKE_S,
    SPIKE_POKE_W,
    SPIKE_POKE_E,
} from '../art/sprites/fx.js';

function spikeSpriteForDirection(dx, dy) {
    if (dy > 0) return ['spikePokeS', SPIKE_POKE_S];
    if (dx < 0) return ['spikePokeW', SPIKE_POKE_W];
    if (dx > 0) return ['spikePokeE', SPIKE_POKE_E];
    return ['spikePokeN', SPIKE_POKE_N];
}

export class HazardFxSystem {
    constructor() {
        this.spikes = [];
        this.flares = [];
    }

    triggerSpikes(tiles, durationMs, now = performance.now()) {
        for (const t of tiles) {
            this.spikes.push({
                x: t.x,
                y: t.y,
                dx: t.dx ?? 0,
                dy: t.dy ?? -1,
                start: now,
                duration: durationMs,
            });
        }
    }

    triggerFire(tiles, durationMs, now = performance.now()) {
        for (const t of tiles) {
            this.flares.push({ x: t.x, y: t.y, start: now, duration: durationMs });
        }
    }

    updateAndDraw(ctx, now = performance.now()) {
        const nextSpikes = [];
        for (const s of this.spikes) {
            const age = now - s.start;
            if (age >= s.duration) continue;
            const p = age / s.duration;
            const frame = p < 0.2 || p > 0.8 ? 0 : 1;
            const [key, def] = spikeSpriteForDirection(s.dx, s.dy);
            const sp = getSpriteFrame(key, def, frame);
            ctx.drawImage(sp.canvas, FRAME_PX + s.x * TILE_PX, FRAME_PX + s.y * TILE_PX);
            nextSpikes.push(s);
        }
        this.spikes = nextSpikes;

        const nextFlares = [];
        for (const f of this.flares) {
            const age = now - f.start;
            if (age >= f.duration) continue;
            const frame = Math.floor((now / 1000) * FIRE_FLARE.fps) + f.x;
            const sp = getSpriteFrame('fireFlare', FIRE_FLARE, frame);
            ctx.drawImage(sp.canvas, FRAME_PX + f.x * TILE_PX, FRAME_PX + f.y * TILE_PX - 2);
            nextFlares.push(f);
        }
        this.flares = nextFlares;
    }
}
