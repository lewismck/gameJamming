// Debug URL flags and sprite gallery registry
// Supported query params:
//   ?debug=fps   -> frame-time & FPS overlay on canvas
//   ?gallery     -> render registered sprites in an animated grid instead of starting game
//   ?sector=N    -> force starting background sector N
//   ?boss        -> spawn boss immediately on game start
//   ?god         -> player takes no damage
//   ?quality=low|med|high -> force rendering quality tier
//   ?debug=director -> gameplay director/telemetry panel (intensity, drops, caps)
//   ?tune=path:value,... -> override BALANCE values (see js/balance.js)

import { parseQualityParam, recordFrameForQuality, getQualityTier } from './render/quality.js';

export function parseDebugFlags(search = typeof window !== 'undefined' ? window.location.search : '') {
    const params = new URLSearchParams(search);
    const debugParam = params.get('debug') || '';
    const sectorRaw = params.get('sector');
    const sector = sectorRaw !== null && sectorRaw !== '' && !Number.isNaN(Number(sectorRaw))
        ? Number(sectorRaw)
        : null;
    return {
        fps: debugParam.split(',').includes('fps') || params.has('fps'),
        director: debugParam.split(',').includes('director'),
        gallery: params.has('gallery'),
        sector,
        boss: params.has('boss'),
        god: params.has('god'),
        quality: parseQualityParam(search),
    };
}

export const debugFlags = parseDebugFlags();

// --- FPS / Frame-time tracker ---
const frameTimes = [];
let lastFrameStamp = 0;

export function recordFrameTime(now = typeof performance !== 'undefined' ? performance.now() : Date.now()) {
    if (lastFrameStamp > 0) {
        const dt = now - lastFrameStamp;
        frameTimes.push(dt);
        if (frameTimes.length > 60) frameTimes.shift();
        recordFrameForQuality(dt);
    }
    lastFrameStamp = now;
}

export function drawFpsOverlay(ctx) {
    if (!debugFlags.fps) return;
    const avg = frameTimes.length
        ? frameTimes.reduce((a, b) => a + b, 0) / frameTimes.length
        : 16.7;
    const fps = Math.round(1000 / Math.max(0.1, avg));
    const tier = (getQualityTier() || 'high').toUpperCase();
    ctx.save();
    ctx.fillStyle = 'rgba(11, 6, 32, 0.84)';
    ctx.fillRect(8, 8, 176, 26);
    ctx.strokeStyle = '#22F0FF';
    ctx.lineWidth = 1;
    ctx.strokeRect(8, 8, 176, 26);
    ctx.fillStyle = avg <= 18 ? '#7CFF4F' : '#FF3355';
    ctx.font = '10px monospace';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${fps} FPS (${avg.toFixed(1)}ms) [${tier}]`, 14, 21);
    ctx.restore();
}

// --- Sprite Gallery Registry ---
const galleryItems = new Map();

export function registerGalleryItem(label, drawFn) {
    galleryItems.set(label, drawFn);
}

export function clearGalleryItems() {
    galleryItems.clear();
}

export function getGalleryItems() {
    return Array.from(galleryItems.entries());
}

let galleryRunning = false;
let galleryTick = 0;

export function startGallery(canvas, ctx) {
    if (!canvas || !ctx) return;
    const overlay = typeof document !== 'undefined' ? document.getElementById('messageOverlay') : null;
    if (overlay) overlay.style.display = 'none';
    galleryRunning = true;

    function renderFrame() {
        if (!galleryRunning) return;
        galleryTick++;
        const w = (canvas.style && parseFloat(canvas.style.width)) || canvas.width;
        const h = (canvas.style && parseFloat(canvas.style.height)) || canvas.height;
        ctx.save();
        ctx.fillStyle = '#0B0620';
        ctx.fillRect(0, 0, w, h);

        const items = getGalleryItems();
        const cols = Math.max(2, Math.min(5, Math.floor(w / 140)));
        const rows = Math.max(1, Math.ceil(items.length / cols));
        const cellW = w / cols;
        const cellH = Math.min(130, (h - 40) / rows);

        ctx.fillStyle = '#22F0FF';
        ctx.font = '12px "Press Start 2P", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('BULLET HECK — SPRITE GALLERY', w / 2, 24);

        items.forEach(([label, drawFn], idx) => {
            const col = idx % cols;
            const row = Math.floor(idx / cols);
            const cx = col * cellW + cellW / 2;
            const cy = 40 + row * cellH + cellH / 2 - 8;

            ctx.save();
            ctx.strokeStyle = 'rgba(255, 46, 151, 0.25)';
            ctx.strokeRect(col * cellW + 6, 40 + row * cellH + 4, cellW - 12, cellH - 8);
            drawFn(ctx, cx, cy, galleryTick);
            ctx.fillStyle = '#FFF7FF';
            ctx.font = '9px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(label, cx, 40 + (row + 1) * cellH - 10);
            ctx.restore();
        });

        ctx.restore();
        drawFpsOverlay(ctx);
        if (typeof requestAnimationFrame !== 'undefined') {
            requestAnimationFrame(renderFrame);
        }
    }

    renderFrame();
}

export function stopGallery() {
    galleryRunning = false;
}


// --- Gameplay Director / Telemetry panel (?debug=director) ---
/**
 * Draws a compact readout of live gameplay state. `rows` is an array of
 * [label, value] pairs supplied by game.js so this module stays decoupled.
 */
export function drawDirectorOverlay(ctx, rows = [], canvasWidth = 800) {
    if (!debugFlags.director || !ctx || rows.length === 0) return;
    const lineH = 12;
    const w = 190;
    const h = rows.length * lineH + 12;
    const x = Math.max(8, canvasWidth - w - 8);
    const y = 40;
    ctx.save();
    ctx.fillStyle = 'rgba(11, 6, 32, 0.84)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#FF2E97';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, w, h);
    ctx.font = '10px monospace';
    ctx.textBaseline = 'top';
    rows.forEach(([label, value], i) => {
        ctx.fillStyle = '#22F0FF';
        ctx.textAlign = 'left';
        ctx.fillText(String(label), x + 6, y + 6 + i * lineH);
        ctx.fillStyle = '#FFF7FF';
        ctx.textAlign = 'right';
        ctx.fillText(String(value), x + w - 6, y + 6 + i * lineH);
    });
    ctx.restore();
}
