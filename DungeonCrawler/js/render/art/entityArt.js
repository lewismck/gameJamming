import { FRAME_PX, TILE_PX } from '../layout.js';
import { getSpriteFrame } from '../spriteCache.js';
import { PLAYER_IDLE, PLAYER_STEP } from './sprites/player.js';
import { SLIME_SPRITE, SPELLCASTER_SPRITE, GREMLIN_SPRITE, ARCH_LICH_SPRITE } from './sprites/enemies.js';

const ENEMY_SPRITES = {
    slime: { id: 'slime', def: SLIME_SPRITE },
    spellcaster: { id: 'spellcaster', def: SPELLCASTER_SPRITE },
    gremlin: { id: 'gremlin', def: GREMLIN_SPRITE },
    archLich: { id: 'archLich', def: ARCH_LICH_SPRITE },
};

function drawShadow(ctx, px, py) {
    ctx.fillStyle = 'rgba(20, 12, 28, 0.45)';
    ctx.fillRect(px + 3, py + 13, 10, 2);
}

export function drawPlayerEntity(ctx, vPlayer, timeMs) {
    const px = Math.round(FRAME_PX + vPlayer.x * TILE_PX);
    const py = Math.round(FRAME_PX + vPlayer.y * TILE_PX);
    drawShadow(ctx, px, py);

    const spriteDef = vPlayer.moving ? PLAYER_STEP : PLAYER_IDLE;
    const key = vPlayer.moving ? 'playerStep' : 'playerIdle';
    const frame = Math.floor((timeMs / 1000) * spriteDef.fps);
    const flash = vPlayer.hitFlashUntil > timeMs ? '#ffffff' : null;
    const sp = getSpriteFrame(key, spriteDef, frame, { flashColor: flash });
    ctx.drawImage(sp.canvas, px, py);
}

export function drawEnemyEntity(ctx, vEnemy, timeMs) {
    const spec = ENEMY_SPRITES[vEnemy.type];
    if (!spec) return;

    const px = Math.round(FRAME_PX + vEnemy.x * TILE_PX);
    const py = Math.round(FRAME_PX + vEnemy.y * TILE_PX);
    drawShadow(ctx, px, py);

    // Phase-offset per enemy id so idle animations feel alive rather than synchronized
    const frame = Math.floor(((timeMs + vEnemy.id * 210) / 1000) * spec.def.fps);
    const flash = vEnemy.hitFlashUntil > timeMs ? '#ffffff' : null;
    const sp = getSpriteFrame(spec.id, spec.def, frame, { flashColor: flash });
    ctx.drawImage(sp.canvas, px, py);
}
