import { BALANCE } from '../config/balance.js';

export const TILE_PX = 16;
export const FRAME_PX = 8;
export const LOGICAL_W = BALANCE.grid.cols * TILE_PX + FRAME_PX * 2; // 160
export const LOGICAL_H = BALANCE.grid.rows * TILE_PX + FRAME_PX * 2; // 192

/**
 * Compute crisp pixel-art canvas dimensions inside an available box.
 * Uses the largest integer scale >= 2, or fractional nearest-neighbour if viewport is tiny.
 */
export function computeBoardLayout(availW, availH, dpr = 1) {
    const safeW = Math.max(1, availW);
    const safeH = Math.max(1, availH);
    const safeDpr = Math.max(1, dpr || 1);

    const fit = Math.min(safeW / LOGICAL_W, safeH / LOGICAL_H);
    const intScale = Math.floor(fit);
    const scale = intScale >= 2 ? intScale : Math.max(0.5, fit);

    const cssWidth = Math.max(1, Math.round(LOGICAL_W * scale));
    const cssHeight = Math.max(1, Math.round(LOGICAL_H * scale));
    const backingWidth = Math.max(1, Math.round(cssWidth * safeDpr));
    const backingHeight = Math.max(1, Math.round(cssHeight * safeDpr));

    return {
        cols: BALANCE.grid.cols,
        rows: BALANCE.grid.rows,
        tilePx: TILE_PX,
        framePx: FRAME_PX,
        logicalW: LOGICAL_W,
        logicalH: LOGICAL_H,
        scale,
        dpr: safeDpr,
        cssWidth,
        cssHeight,
        backingWidth,
        backingHeight,
    };
}

/** Convert pointer client coordinates into grid tile {x, y}, or null if in border/outside. */
export function clientToTile(clientX, clientY, rect, layout) {
    if (!rect || rect.width <= 0 || rect.height <= 0) return null;
    const lx = ((clientX - rect.left) / rect.width) * layout.logicalW;
    const ly = ((clientY - rect.top) / rect.height) * layout.logicalH;

    const tx = Math.floor((lx - layout.framePx) / layout.tilePx);
    const ty = Math.floor((ly - layout.framePx) / layout.tilePx);
    if (tx < 0 || tx >= layout.cols || ty < 0 || ty >= layout.rows) return null;
    return { x: tx, y: ty };
}

/** Convert grid tile {x, y} into client-pixel rectangle & centre for DOM overlays/tooltips. */
export function tileToClient(tx, ty, rect, layout) {
    const scaleX = rect.width / layout.logicalW;
    const scaleY = rect.height / layout.logicalH;
    const left = rect.left + (layout.framePx + tx * layout.tilePx) * scaleX;
    const top = rect.top + (layout.framePx + ty * layout.tilePx) * scaleY;
    const tileW = layout.tilePx * scaleX;
    const tileH = layout.tilePx * scaleY;
    return {
        left,
        top,
        tileW,
        tileH,
        centerX: left + tileW / 2,
        centerY: top + tileH / 2,
    };
}
