import { PALETTE } from '../../config/palette.js';
import { FRAME_PX, TILE_PX } from '../layout.js';

function drawCornerBrackets(ctx, px, py, color) {
    ctx.fillStyle = color;
    // Top-left
    ctx.fillRect(px + 1, py + 1, 3, 1);
    ctx.fillRect(px + 1, py + 1, 1, 3);
    // Top-right
    ctx.fillRect(px + 12, py + 1, 3, 1);
    ctx.fillRect(px + 14, py + 1, 1, 3);
    // Bottom-left
    ctx.fillRect(px + 1, py + 14, 3, 1);
    ctx.fillRect(px + 1, py + 12, 1, 3);
    // Bottom-right
    ctx.fillRect(px + 12, py + 14, 3, 1);
    ctx.fillRect(px + 14, py + 12, 1, 3);
}

function drawOutlineBox(ctx, px, py, color) {
    ctx.fillStyle = color;
    ctx.fillRect(px, py, TILE_PX, 1);
    ctx.fillRect(px, py + TILE_PX - 1, TILE_PX, 1);
    ctx.fillRect(px, py, 1, TILE_PX);
    ctx.fillRect(px + TILE_PX - 1, py, 1, TILE_PX);
}

/**
 * Draw move/attack range highlights, hover indicator, selected target, and move path dots.
 */
export function drawHighlights(ctx, highlights, timeMs) {
    const pulse = Math.sin(timeMs / 240) * 0.14 + 0.28;

    // 1. Valid move tiles (cool blue tint + subtle inset outline)
    for (const t of highlights.moveTargets) {
        const px = FRAME_PX + t.x * TILE_PX;
        const py = FRAME_PX + t.y * TILE_PX;
        ctx.fillStyle = `rgba(91, 110, 225, ${pulse.toFixed(2)})`;
        ctx.fillRect(px + 1, py + 1, TILE_PX - 2, TILE_PX - 2);
        drawOutlineBox(ctx, px, py, PALETTE.moveBlue);
    }

    // 2. Valid attack tiles (ember tint + corner brackets)
    for (const t of highlights.attackTargets) {
        const px = FRAME_PX + t.x * TILE_PX;
        const py = FRAME_PX + t.y * TILE_PX;
        ctx.fillStyle = `rgba(230, 72, 46, ${(pulse + 0.08).toFixed(2)})`;
        ctx.fillRect(px + 1, py + 1, TILE_PX - 2, TILE_PX - 2);
        drawCornerBrackets(ctx, px, py, PALETTE.ember);
    }

    // 3. Hover tile (desktop pointer)
    if (highlights.hoverTile) {
        const px = FRAME_PX + highlights.hoverTile.x * TILE_PX;
        const py = FRAME_PX + highlights.hoverTile.y * TILE_PX;
        ctx.fillStyle = 'rgba(232, 220, 196, 0.16)';
        ctx.fillRect(px + 1, py + 1, TILE_PX - 2, TILE_PX - 2);
    }

    // 4. Move path preview dots
    if (highlights.path && highlights.path.length > 0) {
        for (let i = 0; i < highlights.path.length - 1; i++) {
            const step = highlights.path[i];
            const cx = FRAME_PX + step.x * TILE_PX + 7;
            const cy = FRAME_PX + step.y * TILE_PX + 7;
            ctx.fillStyle = PALETTE.ink;
            ctx.fillRect(cx - 1, cy - 1, 4, 4);
            ctx.fillStyle = PALETTE.bone;
            ctx.fillRect(cx, cy, 2, 2);
        }
    }

    // 5. Selected target (crisp gold border)
    if (highlights.selected) {
        const px = FRAME_PX + highlights.selected.x * TILE_PX;
        const py = FRAME_PX + highlights.selected.y * TILE_PX;
        drawOutlineBox(ctx, px, py, PALETTE.gold);
        drawCornerBrackets(ctx, px, py, PALETTE.white);
    }
}
