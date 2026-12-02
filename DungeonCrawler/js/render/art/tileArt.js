import { PALETTE } from '../../config/palette.js';
import { TILE } from '../../core/grid/tiles.js';
import { isFireTileActive } from '../../core/rules/environment.js';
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
    FIRE_EMBERS,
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
 * and chamber frame with exit lintel) into an offscreen layer. Animated tiles
 * and chests render dynamically on top of the baked stone floor.
 */
export function bakeFloorLayer(ctx, grid, seed) {
    if (!ctx) return;
    drawDungeonFrame(ctx);

    // Paint carved doorway lintel in the north frame directly above row-0 Exit tiles
    for (let x = 0; x < grid.cols; x++) {
        const topTile = grid.get(x, 0);
        if (topTile && topTile.type === TILE.EXIT) {
            const px = FRAME_PX + x * TILE_PX;
            ctx.fillStyle = PALETTE.ink;
            ctx.fillRect(px, 0, TILE_PX, FRAME_PX);
            ctx.fillStyle = PALETTE.stoneLight;
            ctx.fillRect(px + 2, 1, TILE_PX - 4, 1);
            ctx.fillStyle = PALETTE.stone;
            ctx.fillRect(px + 1, 2, TILE_PX - 2, FRAME_PX - 3);
            ctx.fillStyle = PALETTE.stoneDark;
            ctx.fillRect(px + 3, 2, TILE_PX - 6, FRAME_PX - 4);
        }
    }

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

/** Draw animated tiles (spike traps, chests, exit stairwell, fire coals/embers, slime puddles). */
export function drawAnimatedTiles(ctx, grid, slimeMap, timeMs, chestSet = null, turnNumber = 0) {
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
                const active = isFireTileActive(tile, turnNumber);
                const def = active ? FIRE_COALS : FIRE_EMBERS;
                const key = active ? 'fireCoals' : 'fireEmbers';
                const frame = Math.floor((timeMs / 1000) * def.fps) + x + y;
                const sp = getSpriteFrame(key, def, frame);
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

const EXIT_MOTES = [
    { dx: 5, period: 1200, phase: 0, sway: 1.1 },
    { dx: 8, period: 1450, phase: 480, sway: 0.9 },
    { dx: 11, period: 1320, phase: 910, sway: 1.2 },
];

/**
 * Draw objective readability flourishes above the lighting layer:
 * soft warm doorway halo, bouncing golden lintel chevron, and rising sparkle motes.
 * When exitLocked is true (Boss Sanctum), draws iron prison bars and an arcane seal instead.
 */
export function drawExitFlourish(ctx, grid, timeMs = 0, exitLocked = false) {
    if (!ctx || !grid) return;

    const exits = grid.tilesOfType(TILE.EXIT);
    const bob = Math.floor(timeMs / 360) % 2;
    const haloAlpha = 0.08 + 0.07 * (0.5 + 0.5 * Math.sin(timeMs / 280));

    for (const tile of exits) {
        const px = FRAME_PX + tile.x * TILE_PX;
        const py = FRAME_PX + tile.y * TILE_PX;

        if (exitLocked) {
            // Iron gate bars across sealed boss exit
            for (const bx of [px + 4, px + 7, px + 11]) {
                ctx.fillStyle = PALETTE.ink;
                ctx.fillRect(bx - 1, py + 2, 3, 12);
                ctx.fillStyle = PALETTE.steelDark;
                ctx.fillRect(bx, py + 2, 1, 12);
            }
            ctx.fillStyle = PALETTE.ink;
            ctx.fillRect(px + 2, py + 7, TILE_PX - 4, 3);
            ctx.fillStyle = bob === 0 ? PALETTE.arcane : PALETTE.gold;
            ctx.fillRect(px + 6, py + 7, 4, 2);
            continue;
        }

        // 1. Warm golden doorway halo
        ctx.fillStyle = `rgba(244, 180, 27, ${haloAlpha.toFixed(3)})`;
        ctx.fillRect(px - 2, py - 1, TILE_PX + 4, TILE_PX + 2);

        // 2. Bouncing golden arrow tucked in the north-wall lintel
        const ax = px + 5;
        const ay = 1 + bob;
        ctx.fillStyle = PALETTE.gold;
        ctx.fillRect(ax, ay, 6, 1);
        ctx.fillStyle = PALETTE.white;
        ctx.fillRect(ax + 2, ay, 2, 1);
        ctx.fillStyle = PALETTE.gold;
        ctx.fillRect(ax + 1, ay + 1, 4, 1);
        ctx.fillStyle = PALETTE.fire;
        ctx.fillRect(ax + 2, ay + 2, 2, 1);
        ctx.fillStyle = PALETTE.ink;
        ctx.fillRect(ax + 2, ay + 3, 2, 1);

        // 3. Rising golden/white sparkle motes from the glowing archway
        for (const m of EXIT_MOTES) {
            const p = ((timeMs + m.phase) % m.period) / m.period;
            const mx = Math.round(px + m.dx + Math.sin(p * Math.PI * 2 + m.phase) * m.sway);
            const my = Math.round(py + 8 - p * 10);
            ctx.fillStyle = p < 0.25 ? PALETTE.white : p < 0.65 ? PALETTE.gold : PALETTE.fire;
            ctx.fillRect(mx, my, 1, 1);
        }
    }
}
