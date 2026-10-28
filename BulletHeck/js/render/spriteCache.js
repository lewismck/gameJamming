// Offscreen/Canvas sprite cache with DPR scaling
import { getQualityConfig } from './quality.js';

const cache = new Map();

export function renderScale() {
    const maxDpr = getQualityConfig().maxDpr || 2;
    if (typeof window !== 'undefined' && window.devicePixelRatio) {
        return Math.min(window.devicePixelRatio, maxDpr);
    }
    return 1;
}

function makeCanvas(pixelW, pixelH) {
    if (typeof OffscreenCanvas !== 'undefined') {
        try {
            return new OffscreenCanvas(pixelW, pixelH);
        } catch (_e) {
            // Fall back to HTMLCanvasElement if OffscreenCanvas fails
        }
    }
    if (typeof document !== 'undefined') {
        const c = document.createElement('canvas');
        c.width = pixelW;
        c.height = pixelH;
        return c;
    }
    return { width: pixelW, height: pixelH, getContext: () => ({ scale: () => {} }) };
}

export function getSprite(key, w, h, drawFn, dpr = renderScale()) {
    const fullKey = `${key}@${dpr}`;
    let s = cache.get(fullKey);
    if (!s) {
        const pw = Math.max(1, Math.ceil(w * dpr));
        const ph = Math.max(1, Math.ceil(h * dpr));
        const c = makeCanvas(pw, ph);
        const g = c.getContext('2d');
        if (g && typeof g.scale === 'function') {
            g.scale(dpr, dpr);
        }
        drawFn(g, w, h);
        s = { canvas: c, w, h, dpr };
        cache.set(fullKey, s);
    }
    return s;
}

export function drawSprite(ctx, s, cx, cy, rot = 0, sx = 1, sy = 1) {
    if (!s || !s.canvas) return;
    ctx.save();
    ctx.translate(cx, cy);
    if (rot !== 0) ctx.rotate(rot);
    if (sx !== 1 || sy !== 1) ctx.scale(sx, sy);
    ctx.drawImage(s.canvas, -s.w / 2, -s.h / 2, s.w, s.h);
    ctx.restore();
}

export function clearSpriteCache() {
    cache.clear();
}

export function getSpriteCacheSize() {
    return cache.size;
}
