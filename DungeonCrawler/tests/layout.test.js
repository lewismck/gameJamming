import { describe, it, expect } from 'vitest';
import {
    LOGICAL_W,
    LOGICAL_H,
    computeBoardLayout,
    clientToTile,
    tileToClient,
} from '../js/render/layout.js';

describe('render layout', () => {
    it('picks the largest integer scale >= 2 and applies DPR', () => {
        const layout = computeBoardLayout(500, 620, 2);
        // 500/160 = 3.125, 620/192 = 3.229 -> intScale 3
        expect(layout.scale).toBe(3);
        expect(layout.cssWidth).toBe(LOGICAL_W * 3);
        expect(layout.cssHeight).toBe(LOGICAL_H * 3);
        expect(layout.backingWidth).toBe(LOGICAL_W * 3 * 2);
        expect(layout.backingHeight).toBe(LOGICAL_H * 3 * 2);
    });

    it('falls back to fractional scale on very small containers', () => {
        const layout = computeBoardLayout(240, 300, 1);
        expect(layout.scale).toBeCloseTo(240 / LOGICAL_W, 4);
    });

    it('round-trips tileToClient and clientToTile, returning null on outer border', () => {
        const layout = computeBoardLayout(480, 576, 1);
        const rect = { left: 20, top: 40, width: layout.cssWidth, height: layout.cssHeight };

        for (let y = 0; y < 11; y++) {
            for (let x = 0; x < 9; x++) {
                const c = tileToClient(x, y, rect, layout);
                expect(clientToTile(c.centerX, c.centerY, rect, layout)).toEqual({ x, y });
            }
        }

        // Top-left border pixel (inside 8px frame) should return null
        expect(clientToTile(rect.left + 2, rect.top + 2, rect, layout)).toBeNull();
    });
});
