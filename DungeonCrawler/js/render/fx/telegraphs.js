import { PALETTE } from '../../config/palette.js';
import { FRAME_PX, TILE_PX } from '../layout.js';

function traceVisualRay(grid, ox, oy, dx, dy, visualPlayer, visualEnemies, selfId) {
    let cx = ox + dx;
    let cy = oy + dy;
    let endX = ox;
    let endY = oy;
    const px = Math.round(visualPlayer.x);
    const py = Math.round(visualPlayer.y);

    while (grid.inBounds(cx, cy)) {
        if (grid.blocksLOS(cx, cy)) break;
        endX = cx;
        endY = cy;
        if (cx === px && cy === py) break;

        let blockedByEnemy = false;
        for (const ve of visualEnemies.values()) {
            if (ve.id === selfId || ve.hp <= 0) continue;
            if (Math.round(ve.x) === cx && Math.round(ve.y) === cy) {
                blockedByEnemy = true;
                break;
            }
        }
        if (blockedByEnemy) break;

        cx += dx;
        cy += dy;
    }
    return { endX, endY };
}

function drawRayLine(ctx, x1, y1, x2, y2, timeMs) {
    const px1 = FRAME_PX + x1 * TILE_PX + 8;
    const py1 = FRAME_PX + y1 * TILE_PX + 8;
    const px2 = FRAME_PX + x2 * TILE_PX + 8;
    const py2 = FRAME_PX + y2 * TILE_PX + 8;

    const dx = px2 - px1;
    const dy = py2 - py1;
    const steps = Math.max(Math.abs(dx), Math.abs(dy));
    if (steps === 0) return;

    const phase = Math.floor(timeMs / 90);
    for (let i = 3; i <= steps; i += 2) {
        const t = i / steps;
        const x = Math.round(px1 + dx * t);
        const y = Math.round(py1 + dy * t);
        const pulse = (i + phase) % 4 === 0;
        ctx.fillStyle = pulse ? PALETTE.gold : PALETTE.arcane;
        ctx.fillRect(x, y, 2, 2);
    }

    // Impact reticle at end of ray
    const tx = FRAME_PX + x2 * TILE_PX;
    const ty = FRAME_PX + y2 * TILE_PX;
    ctx.fillStyle = phase % 2 === 0 ? PALETTE.gold : PALETTE.ember;
    ctx.fillRect(tx + 2, ty + 2, 3, 1);
    ctx.fillRect(tx + 11, ty + 2, 3, 1);
    ctx.fillRect(tx + 2, ty + 13, 3, 1);
    ctx.fillRect(tx + 11, ty + 13, 3, 1);
}

function drawDangerMarker(ctx, vx, vy, timeMs) {
    const bob = Math.floor(timeMs / 240) % 2;
    const x = Math.round(FRAME_PX + vx * TILE_PX + 7);
    const y = Math.round(FRAME_PX + vy * TILE_PX - 3 - bob);
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(x - 1, y - 1, 4, 7);
    ctx.fillStyle = bob === 0 ? PALETTE.ember : PALETTE.gold;
    ctx.fillRect(x, y, 2, 3);
    ctx.fillRect(x, y + 4, 2, 1);
}

/**
 * Draw telegraphed Spellcaster/Boss aim rays and adjacent Gremlin strike warnings.
 */
export function drawTelegraphs(ctx, grid, visualPlayer, visualEnemies, timeMs = 0) {
    if (!ctx || !grid || !visualEnemies) return;

    const px = Math.round(visualPlayer.x);
    const py = Math.round(visualPlayer.y);

    for (const ve of visualEnemies.values()) {
        if (ve.hp <= 0) continue;
        const ex = Math.round(ve.x);
        const ey = Math.round(ve.y);

        if (ve.aim) {
            const { endX, endY } = traceVisualRay(
                grid,
                ex,
                ey,
                ve.aim.dx,
                ve.aim.dy,
                visualPlayer,
                visualEnemies,
                ve.id,
            );
            drawRayLine(ctx, ex, ey, endX, endY, timeMs);
        }

        if (ve.bossTelegraph?.rays) {
            for (const [dx, dy] of ve.bossTelegraph.rays) {
                const { endX, endY } = traceVisualRay(
                    grid,
                    ex,
                    ey,
                    dx,
                    dy,
                    visualPlayer,
                    visualEnemies,
                    ve.id,
                );
                drawRayLine(ctx, ex, ey, endX, endY, timeMs);
            }
        }

        if (
            ve.type === 'gremlin' &&
            Math.max(Math.abs(ex - px), Math.abs(ey - py)) <= 1
        ) {
            drawDangerMarker(ctx, ve.x, ve.y, timeMs);
        }
    }
}
