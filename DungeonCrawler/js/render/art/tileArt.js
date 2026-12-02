import { PALETTE } from '../../config/palette.js';
import { TILE } from '../../core/grid/tiles.js';
import { FRAME_PX, TILE_PX, LOGICAL_W, LOGICAL_H } from '../layout.js';
import { getSpriteFrame } from '../spriteCache.js';
import {
    FLOOR_VARIANTS,
    WALL_TOP,
    WALL_FACE,
    SPIKE_WALL,
    CHEST_CLOSED,
    START_STAIRS,
    EXIT_STAIRS,
    FIRE_COALS,
    SLIME_PUDDLE,
} from './sprites/tiles.js';

function coordHash(seed, x, y) {
    let h = ((seed ^ (x * 374761393)) + y * 668265263) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    return h >>> 0;
}

function drawDungeonFrame(ctx) {
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

    // Subtle stone outer trim around the 9x11 chamber
    ctx.fillStyle = PALETTE.stoneDark;
    ctx.fillRect(2, 2, LOGICAL_W - 4, FRAME_PX - 3);
    ctx.fillRect(2, LOGICAL_H - FRAME_PX + 1, LOGICAL_W - 4, FRAME_PX - 3);
    ctx.fillRect(2, 2, FRAME_PX - 3, LOGICAL_H - 4);
    ctx.fillRect(LOGICAL_W - FRAME_PX + 1, 2, FRAME_PX - 3, LOGICAL_H - 4);

    // Top highlight bevel & inner shadow
    ctx.fillStyle = PALETTE.stone;
    ctx.fillRect(2, 2, LOGICAL_W - 4, 1);
    ctx.fillRect(2, 2, 1, LOGICAL_H - 4);

    ctx.fillStyle = PALETTE.shadow;
    for (let x = 8; x < LOGICAL_W - 8; x += 16) {
        ctx.fillRect(x, 2, 1, FRAME_PX - 3);
        ctx.fillRect(x, LOGICAL_H - FRAME_PX + 1, 1, FRAME_PX - 3);
    }
    for (let y = 8; y < LOGICAL_H - 8; y += 16) {
        ctx.fillRect(2, y, FRAME_PX - 3, 1);
        ctx.fillRect(LOGICAL_W - FRAME_PX + 1, y, FRAME_PX - 3, 1);
    }
}

/**
 * Bake static dungeon tiles (floor variants, autotiled walls, start stairs,
 * and chamber frame) into an offscreen layer. Animated tiles & chests render
 * dynamically on top of the baked stone floor.
 */
export function bakeFloorLayer(ctx, grid, seed) {
    if (!ctx) return;
    drawDungeonFrame(ctx);

    for (let y = 0; y < grid.rows; y++) {
        for (let x = 0; x < grid.cols; x++) {
            const tile = grid.get(x, y);
            const px = FRAME_PX + x * TILE_PX;
            const py = FRAME_PX + y * TILE_PX;
            const variant = coordHash(seed, x, y) % FLOOR_VARIANTS.frames.length;

            // Always paint floor base first so transparent edges look grounded
            const floorSprite = getSpriteFrame('floor', FLOOR_VARIANTS, variant);
            ctx.drawImage(floorSprite.canvas, px, py);

            if (tile.type === TILE.WALL) {
                const below = grid.get(x, y + 1);
                const isFace = !below || (below.type !== TILE.WALL && below.type !== TILE.SPIKE_WALL);
                const wallSprite = isFace
                    ? getSpriteFrame('wallFace', WALL_FACE, 0)
                    : getSpriteFrame('wallTop', WALL_TOP, 0);
                ctx.drawImage(wallSprite.canvas, px, py);
            } else if (tile.type === TILE.START) {
                const sp = getSpriteFrame('startStairs', START_STAIRS, 0);
                ctx.drawImage(sp.canvas, px, py);
            }
        }
    }
}

/** Draw animated tiles (spike traps, chests, exit stairwell, fire coals, slime puddles). */
export function drawAnimatedTiles(ctx, grid, slimeMap, timeMs, chestSet = null) {
    for (let y = 0; y < grid.rows; y++) {
        for (let x = 0; x < grid.cols; x++) {
            const tile = grid.get(x, y);
            const px = FRAME_PX + x * TILE_PX;
            const py = FRAME_PX + y * TILE_PX;

            if (tile.type === TILE.SPIKE_WALL) {
                const frame = Math.floor((timeMs / 1000) * SPIKE_WALL.fps) + x + y;
                const sp = getSpriteFrame('spikeWall', SPIKE_WALL, frame);
                ctx.drawImage(sp.canvas, px, py);
            } else if (chestSet ? chestSet.has(`${x},${y}`) : tile.type === TILE.CHEST) {
                const frame = Math.floor((timeMs / 1000) * CHEST_CLOSED.fps);
                const sp = getSpriteFrame('chestClosed', CHEST_CLOSED, frame);
                ctx.drawImage(sp.canvas, px, py);
            } else if (tile.type === TILE.EXIT) {
                const frame = Math.floor((timeMs / 1000) * EXIT_STAIRS.fps);
                const sp = getSpriteFrame('exitStairs', EXIT_STAIRS, frame);
                ctx.drawImage(sp.canvas, px, py);
            } else if (tile.type === TILE.FIRE_PIT) {
                const frame = Math.floor((timeMs / 1000) * FIRE_COALS.fps) + x + y;
                const sp = getSpriteFrame('fireCoals', FIRE_COALS, frame);
                ctx.drawImage(sp.canvas, px, py);
            }

            const slimeTurns = slimeMap.get(`${x},${y}`) || 0;
            if (slimeTurns > 0) {
                const frame = Math.floor((timeMs / 1000) * SLIME_PUDDLE.fps) + x;
                const sp = getSpriteFrame('slimePuddle', SLIME_PUDDLE, frame);
                ctx.drawImage(sp.canvas, px, py);
            }
        }
    }
}
