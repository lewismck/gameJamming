import { describe, it, expect, vi } from 'vitest';
import { getBrickPalette, getBallHeatColor, ROW_COLORS } from '../js/render/palette.js';
import { SpriteCache } from '../js/render/SpriteCache.js';
import { Background } from '../js/render/Background.js';
import { Fx } from '../js/render/Fx.js';
import { Paddle } from '../js/Paddle.js';
import { Ball } from '../js/Ball.js';

function createMockCtx() {
    return {
        save: vi.fn(),
        restore: vi.fn(),
        fillRect: vi.fn(),
        clearRect: vi.fn(),
        beginPath: vi.fn(),
        closePath: vi.fn(),
        moveTo: vi.fn(),
        lineTo: vi.fn(),
        arc: vi.fn(),
        fill: vi.fn(),
        stroke: vi.fn(),
        fillText: vi.fn(),
        translate: vi.fn(),
        setTransform: vi.fn(),
        createLinearGradient: () => ({ addColorStop: vi.fn() })
    };
}

describe('Phase B Gameplay Visuals & Quality Guard', () => {
    it('selects dingy neon row palettes and special brick palettes', () => {
        expect(getBrickPalette(0, {}).base).toBe(ROW_COLORS[0].base);
        expect(getBrickPalette(1, { isBomb: true }).base).toBe('#ff334b');
        expect(getBrickPalette(2, { isBonus: true, bonusType: 'LIFE' }).base).toBe('#7dffcf');
        expect(getBrickPalette(2, { isBonus: true, bonusType: 'POINTS' }).base).toBe('#ffd866');
        expect(getBrickPalette(3, { isMultiball: true }).base).toBe('#00e5ff');
    });

    it('heats ball color progressively with combo', () => {
        expect(getBallHeatColor(0).halo).toBe('#7dffcf');
        expect(getBallHeatColor(4).halo).toBe('#00e5ff');
        expect(getBallHeatColor(8).halo).toBe('#ffb347');
        expect(getBallHeatColor(15).halo).toBe('#ff2e88');
    });

    it('renders bevelled bricks, background grid, paddle LED eyes, and ball trail without errors', () => {
        const ctx = createMockCtx();
        const view = { width: 400, height: 600, dpr: 2 };

        const cache = new SpriteCache();
        cache.drawBrick(ctx, 20, 40, 40, 20, 'row_0', ROW_COLORS[0]);
        expect(ctx.fillRect).toHaveBeenCalled();

        const bg = new Background(view);
        bg.update(0.5);
        bg.draw(ctx, 0.5);

        const paddle = new Paddle(view);
        const ball = new Ball(view);
        ball.onPaddle = false;
        ball.x = 180;
        ball.y = 300;
        ball.update(paddle, { keys: {} });

        paddle.triggerHit();
        paddle.updatePersonality([ball], 12);
        paddle.draw(ctx);

        ball.draw(ctx, 12, 6);
        expect(ball.trail.length).toBeGreaterThan(0);
    });

    it('steps down Fx qualityScale when consecutive slow frames occur', () => {
        const fx = new Fx();
        expect(fx.qualityScale).toBe(1.0);

        let t = 1000;
        fx.recordFrameTime(t);
        for (let i = 0; i < 95; i++) {
            t += 30; // 30ms per frame (~33fps)
            fx.recordFrameTime(t);
        }
        expect(fx.qualityScale).toBe(0.5);
    });

    it('renders VHS static burst ticks when life is lost and decays cleanly', () => {
        const ctx = createMockCtx();
        const fx = new Fx();
        fx.triggerStaticBurst(4);
        expect(fx.staticTicks).toBe(4);

        fx.draw(ctx, 400, 600);
        expect(ctx.fillRect).toHaveBeenCalled();

        for (let i = 0; i < 4; i++) {
            fx.update();
        }
        expect(fx.staticTicks).toBe(0);
    });
});
