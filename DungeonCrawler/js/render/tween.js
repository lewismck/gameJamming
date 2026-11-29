export function easeOutQuad(t) {
    const c = Math.max(0, Math.min(1, t));
    return 1 - (1 - c) * (1 - c);
}

export function lerp(a, b, t) {
    return a + (b - a) * t;
}

/**
 * Create a pixel-snapped position tween between tile coordinates.
 */
export function createTileTween(fromX, fromY, toX, toY, durationMs, now = performance.now()) {
    return {
        fromX,
        fromY,
        toX,
        toY,
        start: now,
        duration: Math.max(1, durationMs),
    };
}

export function sampleTileTween(tween, now = performance.now()) {
    const raw = (now - tween.start) / tween.duration;
    const t = easeOutQuad(raw);
    return {
        x: lerp(tween.fromX, tween.toX, t),
        y: lerp(tween.fromY, tween.toY, t),
        done: raw >= 1,
    };
}
