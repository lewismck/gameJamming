import { getSprite } from '../spriteCache.js';
import { on } from '../../events.js';

const VIGNETTE_DURATION = 22;

let vignetteTimer = 0;
let eventsBound = false;

function getDamageVignetteSprite() {
    return getSprite('fx-damage-vignette', 256, 256, (ctx, w, h) => {
        const cx = w / 2;
        const cy = h / 2;
        const grad = ctx.createRadialGradient(cx, cy, w * 0.24, cx, cy, w * 0.72);
        grad.addColorStop(0, 'rgba(255, 0, 64, 0)');
        grad.addColorStop(0.55, 'rgba(255, 20, 80, 0.18)');
        grad.addColorStop(0.85, 'rgba(239, 68, 68, 0.62)');
        grad.addColorStop(1, 'rgba(185, 28, 28, 0.92)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
    });
}

export function triggerDamageVignette(duration = VIGNETTE_DURATION) {
    vignetteTimer = Math.max(vignetteTimer, duration);
}

export function clearDamageVignette() {
    vignetteTimer = 0;
}

export function getDamageVignetteTimer() {
    return vignetteTimer;
}

export function updateDamageVignette(dt = 1) {
    if (vignetteTimer > 0) {
        vignetteTimer = Math.max(0, vignetteTimer - dt);
    }
}

export function drawDamageVignette(ctx, width = 400, height = 600, fallbackFlashTimer = 0) {
    const activeTimer = Math.max(vignetteTimer, fallbackFlashTimer * 2);
    if (!ctx || activeTimer <= 0) return;

    const alpha = Math.min(0.85, (activeTimer / VIGNETTE_DURATION) * 0.85);
    const sprite = getDamageVignetteSprite();

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.drawImage(sprite.canvas, 0, 0, width, height);
    ctx.restore();
}

export function initVignetteEvents() {
    if (eventsBound) return;
    eventsBound = true;

    on('game:start', () => {
        clearDamageVignette();
    });

    on('player:hit', () => {
        triggerDamageVignette();
    });
}
