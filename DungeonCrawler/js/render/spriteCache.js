import { PALETTE } from '../config/palette.js';

const spriteCache = new Map();

export function makeOffscreenCanvas(w, h) {
    if (typeof OffscreenCanvas !== 'undefined') {
        try {
            return new OffscreenCanvas(w, h);
        } catch (_e) {
            // fallback to HTMLCanvasElement
        }
    }
    if (typeof document !== 'undefined') {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        return c;
    }
    return {
        width: w,
        height: h,
        getContext: () => ({
            clearRect: () => {},
            fillRect: () => {},
            drawImage: () => {},
            save: () => {},
            restore: () => {},
        }),
    };
}

/**
 * Compile a string-grid pixel map into a cached offscreen canvas.
 * '.' is transparent; any other character resolves against map.palette -> PALETTE.
 */
export function getPixelSprite(key, rows, paletteMap, { flashColor = null } = {}) {
    const fullKey = flashColor ? `${key}#flash:${flashColor}` : key;
    const cached = spriteCache.get(fullKey);
    if (cached) return cached;

    const h = rows.length;
    const w = rows[0]?.length ?? 0;
    const canvas = makeOffscreenCanvas(w, h);
    const ctx = canvas.getContext('2d');

    if (ctx) {
        for (let y = 0; y < h; y++) {
            const line = rows[y];
            for (let x = 0; x < w; x++) {
                const ch = line[x];
                if (ch === '.') continue;
                const token = paletteMap[ch];
                if (!token) continue;
                ctx.fillStyle = flashColor || PALETTE[token] || token;
                ctx.fillRect(x, y, 1, 1);
            }
        }
    }

    const entry = { canvas, w, h };
    spriteCache.set(fullKey, entry);
    return entry;
}

/** Convenience helper for sprite bundles `{ palette, frames, fps? }`. */
export function getSpriteFrame(spriteId, spriteDef, frameIndex = 0, opts = {}) {
    const idx = ((frameIndex % spriteDef.frames.length) + spriteDef.frames.length) % spriteDef.frames.length;
    return getPixelSprite(`${spriteId}:${idx}`, spriteDef.frames[idx], spriteDef.palette, opts);
}

export function clearSpriteCache() {
    spriteCache.clear();
}

export function getSpriteCacheSize() {
    return spriteCache.size;
}
