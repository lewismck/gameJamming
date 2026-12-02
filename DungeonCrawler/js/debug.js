import { PALETTE } from './config/palette.js';
import { drawPixelText } from './render/pixelFont.js';
import { getSpriteFrame } from './render/spriteCache.js';
import { PLAYER_IDLE, PLAYER_STEP } from './render/art/sprites/player.js';
import { SLIME_SPRITE, SPELLCASTER_SPRITE, GREMLIN_SPRITE, ARCH_LICH_SPRITE } from './render/art/sprites/enemies.js';
import {
    FLOOR_VARIANTS,
    WALL_TOP,
    WALL_FACE,
    SPIKE_WALL,
    CHEST_CLOSED,
    START_STAIRS,
    EXIT_STAIRS,
    FIRE_COALS,
    FIRE_EMBERS,
    FIRE_FLARE,
    SLIME_PUDDLE,
} from './render/art/sprites/tiles.js';
import {
    D20_SPRITE,
    FIREBALL_SPRITE,
    SPIKE_POKE_N,
    SPIKE_POKE_S,
    SPIKE_POKE_W,
    SPIKE_POKE_E,
    SKULL_SPRITE,
} from './render/art/sprites/fx.js';

export function parseDebugFlags(search = typeof window !== 'undefined' ? window.location.search : '') {
    const params = new URLSearchParams(search);
    const rawSeed = params.get('seed');
    const rawDepth = params.get('depth');
    const debugVals = (params.get('debug') || '').split(',').map((s) => s.trim());

    return {
        forcedSeed: rawSeed !== null && /^\d+$/.test(rawSeed) ? Number(rawSeed) >>> 0 : null,
        god: params.has('god'),
        startDepth: rawDepth !== null ? Math.max(0, parseInt(rawDepth, 10) || 0) : 0,
        lightingEnabled: params.get('light') !== 'off',
        debugGrid: debugVals.includes('grid'),
        gallery: params.has('gallery'),
    };
}

const GALLERY_ITEMS = [
    ['playerIdle', PLAYER_IDLE],
    ['playerStep', PLAYER_STEP],
    ['slime', SLIME_SPRITE],
    ['spellcaster', SPELLCASTER_SPRITE],
    ['gremlin', GREMLIN_SPRITE],
    ['archLich', ARCH_LICH_SPRITE],
    ['floor', FLOOR_VARIANTS],
    ['wallTop', WALL_TOP],
    ['wallFace', WALL_FACE],
    ['spikeWall', SPIKE_WALL],
    ['chestClosed', CHEST_CLOSED],
    ['startStairs', START_STAIRS],
    ['exitStairs', EXIT_STAIRS],
    ['fireCoals', FIRE_COALS],
    ['fireEmbers', FIRE_EMBERS],
    ['fireFlare', FIRE_FLARE],
    ['slimePuddle', SLIME_PUDDLE],
    ['d20', D20_SPRITE],
    ['fireball', FIREBALL_SPRITE],
    ['spikePokeN', SPIKE_POKE_N],
    ['spikePokeS', SPIKE_POKE_S],
    ['spikePokeW', SPIKE_POKE_W],
    ['spikePokeE', SPIKE_POKE_E],
    ['skull', SKULL_SPRITE],
];

export function drawGallery(ctx, now) {
    drawPixelText(ctx, 'SPRITE GALLERY', 80, 10, { color: PALETTE.gold });
    const cols = 6;
    const startX = 14;
    const startY = 24;
    const step = 24;

    GALLERY_ITEMS.forEach(([id, def], idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const x = startX + col * step;
        const y = startY + row * step;
        ctx.fillStyle = PALETTE.shadow;
        ctx.fillRect(x - 1, y - 1, 18, 18);
        const fps = def.fps || 2;
        const frame = Math.floor((now / 1000) * fps);
        const sp = getSpriteFrame(id, def, frame);
        ctx.drawImage(sp.canvas, x, y);
    });
}
