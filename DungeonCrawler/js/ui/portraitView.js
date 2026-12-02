import { PALETTE } from '../config/palette.js';
import { getSpriteFrame } from '../render/spriteCache.js';
import { HELM_PORTRAIT, PORTRAIT_FRAME } from '../render/art/sprites/portrait.js';
import { PLAYER_IDLE } from '../render/art/sprites/player.js';
import { FLOOR_VARIANTS, WALL_FACE, EXIT_STAIRS } from '../render/art/sprites/tiles.js';
import { SLIME_SPRITE, GREMLIN_SPRITE } from '../render/art/sprites/enemies.js';
import { SKULL_SPRITE } from '../render/art/sprites/fx.js';

const IDLE_SEQUENCE = [
    PORTRAIT_FRAME.CENTER,
    PORTRAIT_FRAME.CENTER,
    PORTRAIT_FRAME.LEFT,
    PORTRAIT_FRAME.CENTER,
    PORTRAIT_FRAME.RIGHT,
    PORTRAIT_FRAME.CENTER,
    PORTRAIT_FRAME.BLINK,
];

function prefersReducedMotion() {
    return (
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
}

/**
 * Animates Sir Stubby's DOOM-Guy style close-up helm portrait in the HUD
 * plus the storybook Main Menu vignette and Game Over pixel skull.
 */
export class PortraitView {
    constructor(doc = document) {
        this.slot = doc.getElementById('portrait-slot');
        this.portraitCanvas = doc.getElementById('portrait-canvas');
        this.portraitCtx = this.portraitCanvas?.getContext?.('2d') || null;

        this.menuOverlay = doc.getElementById('main-menu-overlay');
        this.menuVignette = doc.getElementById('menu-vignette');
        this.vignetteCtx = this.menuVignette?.getContext?.('2d') || null;

        this.skullCanvas = doc.getElementById('gameover-skull');
        this.skullCtx = this.skullCanvas?.getContext?.('2d') || null;

        this.isLowHp = false;
        this.hurtUntil = 0;
        this.grinUntil = 0;
        this._rafId = null;

        this._drawStaticSkull();
    }

    _drawStaticSkull() {
        if (!this.skullCtx) return;
        const sp = getSpriteFrame('skull', SKULL_SPRITE, 0);
        this.skullCtx.clearRect(0, 0, 16, 16);
        this.skullCtx.drawImage(sp.canvas, 0, 0);
    }

    setLowHp(low) {
        this.isLowHp = !!low;
        this.slot?.classList.toggle('low-hp', this.isLowHp);
    }

    triggerHurt(durationMs = 420) {
        const now = performance.now();
        this.hurtUntil = now + durationMs;
        if (this.slot && !prefersReducedMotion()) {
            this.slot.classList.remove('wobble');
            void this.slot.offsetWidth;
            this.slot.classList.add('wobble');
        }
    }

    triggerGrin(durationMs = 900) {
        this.grinUntil = performance.now() + durationMs;
    }

    startLoop() {
        if (this._rafId !== null || typeof requestAnimationFrame === 'undefined') return;
        const tick = (now) => {
            this.render(now);
            this._rafId = requestAnimationFrame(tick);
        };
        this._rafId = requestAnimationFrame(tick);
    }

    destroy() {
        if (this._rafId !== null && typeof cancelAnimationFrame !== 'undefined') {
            cancelAnimationFrame(this._rafId);
            this._rafId = null;
        }
    }

    _pickFrameIndex(now) {
        if (now < this.hurtUntil) return PORTRAIT_FRAME.HURT;
        if (now < this.grinUntil) return PORTRAIT_FRAME.GRIN;
        if (prefersReducedMotion()) {
            return this.isLowHp ? PORTRAIT_FRAME.LOW0 : PORTRAIT_FRAME.CENTER;
        }
        if (this.isLowHp) {
            return Math.floor(now / 360) % 2 === 0 ? PORTRAIT_FRAME.LOW0 : PORTRAIT_FRAME.LOW1;
        }
        const beat = Math.floor(now / 650) % IDLE_SEQUENCE.length;
        return IDLE_SEQUENCE[beat];
    }

    render(now = performance.now()) {
        if (this.portraitCtx) {
            const frame = this._pickFrameIndex(now);
            const flash = now < this.hurtUntil - 260 ? '#ffffff' : null;
            const sp = getSpriteFrame('helmPortrait', HELM_PORTRAIT, frame, { flashColor: flash });
            this.portraitCtx.clearRect(0, 0, 16, 16);
            this.portraitCtx.drawImage(sp.canvas, 0, 0);
        }

        if (this.vignetteCtx && this.menuOverlay?.classList.contains('active')) {
            this._drawMenuVignette(now);
        }
    }

    _drawMenuVignette(now) {
        const g = this.vignetteCtx;
        const t = prefersReducedMotion() ? 0 : now;

        g.fillStyle = PALETTE.floorDark;
        g.fillRect(0, 0, 96, 36);
        for (let x = 0; x < 96; x += 16) {
            g.drawImage(getSpriteFrame('wallFace', WALL_FACE, 0).canvas, x, 0);
            g.drawImage(getSpriteFrame('floor', FLOOR_VARIANTS, x % 2).canvas, x, 16);
        }
        g.drawImage(
            getSpriteFrame('exitStairs', EXIT_STAIRS, Math.floor((t / 1000) * EXIT_STAIRS.fps)).canvas,
            40,
            2,
        );
        g.drawImage(
            getSpriteFrame('playerIdle', PLAYER_IDLE, Math.floor((t / 1000) * PLAYER_IDLE.fps)).canvas,
            40,
            18,
        );
        g.drawImage(
            getSpriteFrame('slime', SLIME_SPRITE, Math.floor((t / 1000) * SLIME_SPRITE.fps)).canvas,
            12,
            18,
        );
        g.drawImage(
            getSpriteFrame('gremlin', GREMLIN_SPRITE, Math.floor((t / 1000) * GREMLIN_SPRITE.fps)).canvas,
            68,
            18,
        );
    }
}
