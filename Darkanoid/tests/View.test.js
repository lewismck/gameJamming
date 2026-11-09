import { describe, it, expect, vi } from 'vitest';
import { View } from '../js/View.js';
import { CANVAS_MIN_WIDTH, CANVAS_MIN_HEIGHT, MAX_DPR } from '../js/Config.js';

describe('View', () => {
    it('scales backing canvas by DPR while keeping logical width/height in CSS pixels', () => {
        const canvas = { width: 0, height: 0, style: {} };
        const ctx = { setTransform: vi.fn() };
        const view = new View(canvas, ctx);

        view.resize({ getBoundingClientRect: () => ({ width: 400, height: 700 }) }, 2);

        expect(view.width).toBe(400);
        expect(view.height).toBe(700);
        expect(view.dpr).toBe(2);
        expect(canvas.width).toBe(800);
        expect(canvas.height).toBe(1400);
        expect(canvas.style.width).toBe('400px');
        expect(canvas.style.height).toBe('700px');
        expect(ctx.setTransform).toHaveBeenCalledWith(2, 0, 0, 2, 0, 0);
    });

    it('clamps DPR to MAX_DPR and enforces minimum logical dimensions', () => {
        const canvas = { width: 0, height: 0, style: {} };
        const ctx = { setTransform: vi.fn() };
        const view = new View(canvas, ctx);

        view.resize({ getBoundingClientRect: () => ({ width: 120, height: 100 }) }, 4);

        expect(view.width).toBe(CANVAS_MIN_WIDTH);
        expect(view.height).toBe(CANVAS_MIN_HEIGHT);
        expect(view.dpr).toBe(MAX_DPR);
        expect(canvas.width).toBe(Math.round(CANVAS_MIN_WIDTH * MAX_DPR));
        expect(canvas.height).toBe(Math.round(CANVAS_MIN_HEIGHT * MAX_DPR));
    });
});
